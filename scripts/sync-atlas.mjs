// Offline import from a reviewed, trusted checkout of github.com/jqrzzz/lldm.
// Never fetch or run the directory during a request or a storefront build.
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { strict as assert } from "node:assert";

if (!process.argv[2]) throw new Error("Usage: node scripts/sync-atlas.mjs ../lldm");
const dir = resolve(process.argv[2]);
const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
assert(!git("status", "--porcelain", "--", "lib", "public/church-photos"), "Use a clean directory snapshot");
const revision = git("rev-parse", "HEAD");
const load = file => import(pathToFileURL(join(dir, "lib", file)).href);
const { pilotDirectory } = await load("pilot-directory.mjs");
const { churchPhotoFor } = await load("directory-data/church-photos.mjs");
const photos = [];
const ids = new Set();
const places = pilotDirectory.churches.map(church => {
  const { slug: id, name, locality: city, country_code: code, region, latitude, longitude } = church;
  assert(/^[\w-]+$/.test(id) && !ids.has(id) && /^[A-Z]{2}$/.test(code));
  ids.add(id);
  assert([name, city, region].every(x => typeof x === "string" && x.trim()));
  assert(name.length <= 140 && city.length <= 80);
  assert(Number.isFinite(latitude) && Math.abs(latitude) <= 90);
  assert(Number.isFinite(longitude) && Math.abs(longitude) <= 180);
  const image = churchPhotoFor(church);
  if (image) {
    const { src, width, height, alt, author, year, source, license, licenseUrl } = image;
    assert(/^\/church-photos\/[\w-]+\.jpg$/.test(src) && author && license);
    assert(source.startsWith("https://commons.wikimedia.org/") && /^https:\/\/(creativecommons.org|commons.wikimedia.org)\//.test(licenseUrl));
    photos.push({ id, src, width, height, alt, author, year, source, license, licenseUrl });
  }
  // Only city-scale markers. Never transfer addresses, broadcasts, service
  // schedules, invitation links, research notes or directory account data.
  return { id, name, city, code, region: region.split(",")[0], latitude: +latitude.toFixed(2), longitude: +longitude.toFixed(2) };
});
assert(places.length && photos.length);
await mkdir("public/church-photos", { recursive: true });
for (const photo of photos) {
  await copyFile(join(dir, "public", photo.src), join("public", photo.src));
}
const lines = rows => "[\n" + rows.map(row => "  " + JSON.stringify(row)).join(",\n") + "\n]\n";
await writeFile("src/lib/atlas/places.json", lines(places));
await writeFile("src/lib/atlas/photos.json", lines(photos));
await writeFile("src/lib/atlas/source.json", JSON.stringify({ revision, countries: new Set(places.map(p => p.code)).size, churches: places.length }) + "\n");
console.log(places.length, "public listings,", photos.length, "credited photographs from", revision);
