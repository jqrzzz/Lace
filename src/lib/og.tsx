/* eslint-disable @next/next/no-img-element -- ImageResponse accepts raw image elements only. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png" as const;

const ivory = "#fff9f0";
const burgundy = "#54222c";
const imageWidth = 570;

async function brandAsset(name: "lace-by-la-luz" | "lace-by-la-luz-ivory" | "rosette") {
  const svg = await readFile(join(process.cwd(), "public/brand", name + ".svg"));
  return "data:image/svg+xml;base64," + svg.toString("base64");
}

async function illustration(path?: string) {
  // Only bundled studies can be read. Never fetch a catalog URL or a user-supplied path.
  if (!path || !/^\/images\/(shop|traveler|story|craft|pendant)\/[a-z0-9-]+\.webp$/.test(path)) return;
  const source = await readFile(join(process.cwd(), "public/images", path.slice("/images/".length)));

  // ImageResponse does not decode WebP. Focus wide campaign covers on the portrait.
  const art = sharp(source);
  if (path.endsWith("-portrait.webp") || path === "/images/craft/light.webp") {
    const { width, height } = await art.metadata();
    art.extract({
      left: Math.round(width * (path.endsWith("light.webp") ? 0.54 : /nairobi|bogota/.test(path) ? 0.49 : 0.51)), top: 0,
      width: Math.round(width * 0.36), height,
    });
  }
  const jpeg = await art
    .resize(imageWidth, OG_SIZE.height, { position: path.startsWith("/images/shop/") ? "top" : "center" })
    .jpeg({ quality: 90 })
    .toBuffer();
  return "data:image/jpeg;base64," + jpeg.toString("base64");
}

interface ShareArt {
  label: string;
  title: string;
  caption: string;
  image?: string;
  dark?: boolean;
}

export async function shareImage({ label, title, caption, image, dark }: ShareArt) {
  // Static Latin weight 500 instances of the site's @fontsource-variable families.
  // ImageResponse needs TTF instead of the browser's variable WOFF2 files.
  const [serif, sans, logo, photo] = await Promise.all([
    readFile(join(process.cwd(), "src/lib/og-fonts/CormorantGaramond-Medium.ttf")),
    readFile(join(process.cwd(), "src/lib/og-fonts/Inter-Medium.ttf")),
    brandAsset(dark ? "lace-by-la-luz-ivory" : "lace-by-la-luz"),
    illustration(image),
  ]);
  const ink = dark ? ivory : burgundy;
  return new ImageResponse(
    <div style={{
      ...OG_SIZE, display: "flex", backgroundColor: dark ? burgundy : ivory,
      color: ink, fontFamily: "Inter", fontWeight: 500,
    }}>
      <div style={{
        display: "flex", flexDirection: "column", justifyContent: "space-between",
        width: OG_SIZE.width - imageWidth, padding: "56px 54px 62px 64px",
      }}>
        <img src={logo} alt="" width={242} height={76} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{
            fontSize: 18, letterSpacing: "0.14em", textTransform: "uppercase",
            display: "block", lineClamp: 1, marginBottom: 18,
          }}>
            {label}
          </div>
          <div style={{
            fontFamily: "Cormorant", fontSize: title.length > 22 ? 72 : title.length > 11 ? 82 : 94,
            letterSpacing: "-0.03em", lineHeight: 1, display: "block", lineClamp: 3, wordBreak: "break-word",
          }}>
            {title.replace(/\b(for|in|of) /g, "$1\u00a0")}
          </div>
        </div>
        <div style={{
          fontSize: 22, borderTop: "1px solid #b89972", paddingTop: 24, display: "block", lineClamp: 1,
        }}>
          {caption}
        </div>
      </div>
      {photo ? (
        <img src={photo} alt="" width={imageWidth} height={OG_SIZE.height} />
      ) : (
        <div style={{
          display: "flex", width: imageWidth, backgroundColor: "#eddacc",
          alignItems: "center", justifyContent: "center",
        }}>
          <img src={await brandAsset("rosette")} alt="" width={406} height={406} />
        </div>
      )}
    </div>,
    {
      ...OG_SIZE,
      // Stable card URLs can outlive a catalog edit. Avoid the immutable one-year default.
      headers: {
        "cache-control": process.env.NODE_ENV === "development"
          ? "no-store"
          : "public, max-age=300, stale-while-revalidate=3600",
      },
      fonts: [
        { name: "Cormorant", data: serif, weight: 500 },
        { name: "Inter", data: sans, weight: 500 },
      ],
    },
  );
}
