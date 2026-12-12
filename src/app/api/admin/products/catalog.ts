import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { actorLabel, getAdminActor } from "@/lib/admin-auth";
import { writeAudit } from "@/lib/agent/store";
import { fail, ok } from "@/lib/api";
import { getLaceDb } from "@/lib/db";
import { productColumns, type CatalogProduct } from "@/lib/lace/catalog-data";
import { categories, skuFor, validCount, validSlug } from "@/lib/lace/catalog-values";

export type ProductParams = { params: Promise<{ slug: string }> };
type Action = "create" | "update" | "archive" | "restore" | "addColor" | "stock";
type Fields = Record<string, unknown>;
const object = (v: unknown): v is Fields => !!v && typeof v === "object" && !Array.isArray(v);
const invalid = (message: string) => fail(message, { status: 400 });
const conflict = () => fail("This record changed. Reload before editing it again.", { status: 409 });
const unavailable = () => fail("Couldn’t confirm the change. Reload to check the catalog.", { status: 503 });

// Only editable fields may be written. Merge metadata on the server so an
// owner changing a tagline never loses personality tags or future fields.
function productFields(body: Fields, current: CatalogProduct | null) {
  const patch: Fields = {};
  const name = body.name === undefined ? current?.name : body.name;
  const category = body.category === undefined ? current?.category : body.category;
  const price = body.price_cents === undefined ? current?.price_cents : body.price_cents;
  const compare = body.compare_at_cents === undefined ? current?.compare_at_cents : body.compare_at_cents;
  if (typeof name !== "string" || !name.trim() || name.length > 160) return "Enter a product name of up to 160 characters.";
  if (typeof category !== "string" || !categories.includes(category)) return "Choose a collection.";
  if (!validCount(price) || !price || price > 99999999) return "Enter a positive price with at most two decimal places.";
  if (compare != null && (!validCount(compare) || compare < price)) return "The comparison price must match or exceed the sale price.";
  if (current && price !== current.price_cents && current.product_variants.some((v) => v.price_cents !== null)) {
    return "Remove color price overrides before changing the product price.";
  }
  if (body.name !== undefined) patch.name = name.trim();
  if (body.category !== undefined) patch.category = category;
  if (body.price_cents !== undefined) patch.price_cents = price;
  if (body.compare_at_cents !== undefined) patch.compare_at_cents = compare;
  for (const key of ["subtitle", "description", "hero_copy", "accent_gradient"]) {
    const value = body[key];
    if (value === undefined) continue;
    if (value !== null && (typeof value !== "string" || value.length > 10000)) return "Check the product text.";
    patch[key] = value?.trim() || null;
  }
  if (body.featured !== undefined) {
    if (typeof body.featured !== "boolean") return "Check the featured setting.";
    patch.featured = body.featured;
  }
  if (body.sort !== undefined) {
    if (typeof body.sort !== "number" || !validCount(Math.abs(body.sort))) return "Enter a whole number for sort order.";
    patch.sort = body.sort;
  }
  if (body.metadata !== undefined) {
    const meta = body.metadata;
    if (!object(meta)) return "Check product details.";
    const details = { ...current?.metadata };
    if (meta.style !== undefined) {
      if (typeof meta.style !== "string") return "Check the style.";
      details.style = meta.style.trim();
    }
    if (meta.preOrder !== undefined) {
      if (typeof meta.preOrder !== "boolean") return "Check the pre-order setting.";
      details.preOrder = meta.preOrder;
    }
    for (const key of ["features", "care"] as const) {
      if (meta[key] === undefined) continue;
      const values = meta[key];
      if (!Array.isArray(values) || !values.every((v) => typeof v === "string")) return "Check features and care instructions.";
      details[key] = values;
    }
    patch.metadata = details;
  }
  return Object.keys(patch).length ? patch : "Enter product details.";
}

// Keep the existing owner-only catalog policy. Every edit is one conditional
// database write. Timestamps come from the update triggers in migration 0001.
export async function mutateCatalog(req: NextRequest, action: Action, slug?: string) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Sign in to manage the catalog.", { status: 401 });
  if (actor.role !== "owner" || actor.id === "demo") return fail("Catalog changes require an owner.", { status: 403 });
  const db = getLaceDb();
  if (!db) return unavailable();
  const body: unknown = await req.json().catch(() => null);
  if (!object(body)) return invalid("Check the submitted fields.");
  const key = action === "create" ? body.slug : slug;
  if (!validSlug(key)) return invalid("Use lowercase letters, numbers and dashes in the URL.");
  const audit: Fields = { slug: key };
  let productId: string;
  let updatedAt: string;
  if (action === "create") {
    const fields = productFields(body, null);
    if (typeof fields === "string") return invalid(fields);
    const { data, error } = await db.from("products")
      .insert({ ...fields, slug: key, active: false }).select("id, updated_at").single();
    if (error?.code === "23505") return invalid("This URL already belongs to a product.");
    if (error || !data) return unavailable();
    productId = data.id;
    updatedAt = data.updated_at;
    audit.name = fields.name;
  } else {
    const result = await db.from("products").select(productColumns).eq("slug", key).maybeSingle();
    if (result.error) return unavailable();
    if (!result.data) return fail("Product not found.", { status: 404 });
    const product = result.data as CatalogProduct;
    const variants = product.product_variants;
    productId = product.id;

    if (action === "stock" || action === "addColor") {
      const { stock, low_stock_alert } = body;
      if (!validCount(stock) || !validCount(low_stock_alert)) return invalid("Enter nonnegative whole numbers for stock and low stock alerts.");
      if ("price_cents" in body) return invalid("All colors use the product price.");
      const counts = { stock, low_stock_alert };
      if (action === "stock") {
        const existing = variants.find((v) => v.id === body.id);
        if (!existing) return fail("Color not found on this product.", { status: 404 });
        if (body.updated_at !== existing.updated_at) return conflict();
        const change = body.inherit === true ? { ...counts, price_cents: null } : counts;
        const { data, error } = await db.from("product_variants").update(change)
          .eq("id", existing.id).eq("product_id", product.id).eq("updated_at", existing.updated_at)
          .select("updated_at").maybeSingle();
        if (error) return unavailable();
        if (!data) return conflict();
        updatedAt = data.updated_at;
        Object.assign(audit, { sku: existing.sku, previous_stock: existing.stock, ...change });
      } else {
        if (body.updated_at !== product.updated_at) return conflict();
        const color = typeof body.variant_name === "string" ? body.variant_name.trim().replace(/\s+/g, " ") : "";
        const sku = skuFor(key, color);
        if (!sku || color.length > 60) return invalid("Enter a short color name.");
        if (variants.some((v) => v.variant_name.trim().toLowerCase() === color.toLowerCase())) {
          return invalid("This color is already listed.");
        }
        // A deterministic SKU and the database's unique constraint also
        // protect against duplicate submissions in separate browser tabs.
        const { data, error } = await db.from("product_variants").insert({
          product_id: product.id, variant_name: color, sku, ...counts,
          price_cents: null, sort: Math.max(0, ...variants.map((v) => v.sort)) + 1,
        }).select("updated_at").single();
        if (error?.code === "23505") return invalid("This SKU is already in use. Choose a different color name.");
        if (error || !data) return unavailable();
        updatedAt = data.updated_at;
        Object.assign(audit, { sku, ...counts });
      }
    } else {
      if (product.updated_at !== body.updated_at) return conflict();
      if (action === "restore" && (!variants.some((v) => v.stock > 0) ||
          variants.some((v) => v.price_cents != null && v.price_cents !== product.price_cents))) {
        return invalid("Add stock and resolve conflicting prices before publishing.");
      }
      const fields = action === "update" ? productFields(body, product) : { active: action === "restore" };
      if (typeof fields === "string") return invalid(fields);
      const { data, error } = await db.from("products").update(fields)
        .eq("id", product.id).eq("updated_at", product.updated_at).select("updated_at").maybeSingle();
      if (error) return unavailable();
      if (!data) return conflict();
      updatedAt = data.updated_at;
      audit.changed_fields = Object.keys(fields);
      if (fields.price_cents !== undefined && fields.price_cents !== product.price_cents) {
        audit.previous_price_cents = product.price_cents;
        audit.price_cents = fields.price_cents;
      }
    }
  }

  await writeAudit({
    actor_type: "user", actor_label: actorLabel(actor),
    action: `product.${action}`, entity_type: "product", entity_id: productId, metadata: audit,
  });
  for (const path of ["/admin/products", `/admin/products/${key}/edit`, `/product/${key}`, "/shop", "/", "/sitemap.xml"]) {
    revalidatePath(path);
  }
  return ok({ slug: key, updated_at: updatedAt });
}
