import type { NextRequest } from "next/server";
import { mutateCatalog, type ProductParams } from "../../catalog";

export async function POST(req: NextRequest, { params }: ProductParams) {
  return mutateCatalog(req, "addColor", (await params).slug);
}

export async function PATCH(req: NextRequest, { params }: ProductParams) {
  return mutateCatalog(req, "stock", (await params).slug);
}
