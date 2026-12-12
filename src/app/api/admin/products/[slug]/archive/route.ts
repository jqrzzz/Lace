import type { NextRequest } from "next/server";
import { mutateCatalog, type ProductParams } from "../../catalog";

export async function POST(req: NextRequest, { params }: ProductParams) {
  return mutateCatalog(req, "archive", (await params).slug);
}
