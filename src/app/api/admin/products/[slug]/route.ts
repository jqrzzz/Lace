import type { NextRequest } from "next/server";
import { mutateCatalog, type ProductParams } from "../catalog";

export async function PATCH(req: NextRequest, { params }: ProductParams) {
  return mutateCatalog(req, "update", (await params).slug);
}
