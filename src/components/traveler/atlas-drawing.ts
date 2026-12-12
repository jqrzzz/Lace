import rings from "./atlas-coastlines.json";
import { projector, rad, vector, visiblePins, type AtlasPoint, type Position, type Vector } from "./atlas-projection";

// Public domain Natural Earth, 1:110m land and lakes (naturalearthdata.com).
// https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
// Each GeoJSON polygon ring, omitting the repeated endpoint, is stored as
// alternating longitude/latitude values in tenths of a degree. No map service.
const coastlines = rings.map(ring => {
  const path = [];
  for (let i = 0; i < ring.length; i += 2) {
    path.push(vector({ longitude: ring[i] / 10, latitude: ring[i + 1] / 10 }));
  }
  return [...path, path[0]];
});

// Sample land along parallels, keeping dots equally spaced toward the poles.
// Even/odd intersections also cut the lakes out of the continents.
function stipple() {
  const dots = [];
  for (let lat = -89.4; lat < 90; lat += 1.2) {
    const crossings = [];
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const y = ring[i + 1], end = ring[j + 1];
        if ((y > lat * 10) === (end > lat * 10)) continue;
        crossings.push((ring[i] + (lat * 10 - y) / (end - y) * (ring[j] - ring[i])) / 10);
      }
    }
    crossings.sort((a, b) => a - b);
    const pitch = 1.2 / Math.cos(lat * rad);
    for (let i = 0; i < crossings.length; i += 2) {
      for (let lon = Math.ceil(crossings[i] / pitch) * pitch; lon < crossings[i + 1]; lon += pitch) {
        dots.push(vector({ latitude: lat, longitude: lon }));
      }
    }
  }
  return dots;
}

const dots = stipple();
const grid = [
  ...Array.from({ length: 24 }, (_, i) =>
    Array.from({ length: 91 }, (_, j) => vector({ longitude: 15 * i, latitude: 2 * j - 90 }))),
  ...Array.from({ length: 11 }, (_, i) =>
    Array.from({ length: 181 }, (_, j) => vector({ longitude: 2 * j, latitude: 15 * i - 75 }))),
];
const circle = Math.PI * 2;

export function drawAtlas(
  ctx: CanvasRenderingContext2D, size: number, center: Position, points: readonly AtlasPoint[], selected: string,
) {
  const mid = size / 2, radius = size * .473;
  const project = projector(center, size);
  const gold = ctx.createLinearGradient(size * .15, 0, size * .67, size);
  gold.addColorStop(0, "#d2a165");
  gold.addColorStop(.29, "#fff3c7");
  gold.addColorStop(.66, "#e6b16f");
  gold.addColorStop(1, "#94512e");

  function lines(paths: Vector[][], width: number, opacity: number) {
    ctx.beginPath();
    for (const path of paths) {
      let visible = false;
      for (const point of path) {
        const { x, y, z } = project(point);
        if (z > 0) {
          if (visible) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        visible = z > 0;
      }
    }
    ctx.lineWidth = width;
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.clearRect(0, 0, size, size);
  lines(grid, .68, .34);
  lines(coastlines, .76, .82);
  ctx.fillStyle = "#fff";
  ctx.globalAlpha = .83;
  for (const dot of dots) {
    const { x, y, z } = project(dot);
    if (z <= 0) continue;
    const r = size * .00225 * Math.sqrt(z);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;

  // Graduations around the rim of a brass instrument.
  ctx.beginPath();
  ctx.arc(mid, mid, radius, 0, circle);
  ctx.moveTo(mid + radius + 2, mid);
  ctx.arc(mid, mid, radius + 2, 0, circle);
  for (let i = 0; i < 180; i++) {
    const x = Math.cos(i * 2 * rad), y = Math.sin(i * 2 * rad);
    const end = i % 15 === 0 ? .499 : i % 5 === 0 ? .494 : .488;
    ctx.moveTo(mid + x * size * .481, mid + y * size * .481);
    ctx.lineTo(mid + x * size * end, mid + y * size * end);
  }
  ctx.lineWidth = .72;
  ctx.strokeStyle = "#fff";
  ctx.stroke();

  // Tint the entire impression in one pass instead of shading each dot.
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "source-over";
  const pins = visiblePins(points, selected, project);
  // The matched place and editions are drawn last, above the directory.
  for (let i = pins.length - 1; i >= 0; i--) {
    const { x, y, radius: r, point } = pins[i];
    const active = point.id === selected;
    if (active || point.edition) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      glow.addColorStop(0, "#fff4bb");
      glow.addColorStop(1, "rgba(255, 190, 83, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, circle);
    ctx.fillStyle = active ? "#481220" : point.edition ? "#f8be63" : "#fff5da";
    ctx.fill();
    ctx.strokeStyle = active || point.edition ? "#fff6cd" : "#5b1427";
    ctx.lineWidth = active || point.edition ? 1.6 : 1.3;
    ctx.stroke();
    if (active) {
      ctx.beginPath();
      ctx.arc(x, y, r + 4, 0, circle);
      ctx.lineWidth = .85;
      ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      for (let petal = 0; petal < 12; petal++) {
        ctx.rotate(circle / 12);
        ctx.moveTo(0, 1.8);
        ctx.quadraticCurveTo(-3, 6, 0, 10.8);
        ctx.quadraticCurveTo(3, 6, 0, 1.8);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
  return pins;
}
