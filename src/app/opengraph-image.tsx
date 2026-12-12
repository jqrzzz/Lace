import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og";
import { EDITIONS } from "@/lib/traveler";

export const alt = "Lace by La Luz · The Traveler Collection";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

async function artwork(name: string) {
  const svg = await readFile(path.join(process.cwd(), "public/brand", name + ".svg"));
  return `data:image/svg+xml;base64,${svg.toString("base64")}`;
}

export default async function Image() {
  const logo = await artwork("lace-by-la-luz");
  const stamps = await Promise.all(EDITIONS.map(e => artwork(e.slug)));
  return new ImageResponse(
    <div style={{
      width: "100%", height: "100%", display: "flex", flexDirection: "column",
      backgroundColor: "#fff9ef", color: "#58232e", alignItems: "center", justifyContent: "center",
      borderTop: "14px solid #58232e", borderBottom: "14px solid #58232e",
    }}>
      <img src={logo} width={306} height={96} alt="" />
      <div style={{ display: "flex", margin: "60px 0 42px", gap: 48 }}>
        {stamps.map((stamp, i) => (
          <img key={i} src={stamp} width={158} height={158} style={{ transform: `rotate(${i % 2 ? 9 : -9}deg)` }} alt="" />
        ))}
      </div>
      <div style={{ display: "flex", fontSize: 35, letterSpacing: "0.14em" }}>THE TRAVELER COLLECTION</div>
    </div>,
    size,
  );
}
