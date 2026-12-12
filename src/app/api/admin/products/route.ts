import type { NextRequest } from "next/server";
import { mutateCatalog } from "./catalog";

export function POST(req: NextRequest) {
  return mutateCatalog(req, "create");
}
