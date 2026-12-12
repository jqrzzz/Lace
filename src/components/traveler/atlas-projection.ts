export type Position = { latitude: number; longitude: number };
export type AtlasPoint = Position & { id: string; city: string; edition?: string };
export type Vector = { x: number; y: number; z: number };
export type Pin = { point: AtlasPoint; x: number; y: number; radius: number };
export const rad = Math.PI / 180;

export function vector({ latitude, longitude }: Position): Vector {
  const parallel = Math.cos(latitude * rad);
  return {
    x: parallel * Math.sin(longitude * rad),
    y: Math.sin(latitude * rad),
    z: parallel * Math.cos(longitude * rad),
  };
}

// Orthographic projection. The visible half of the globe has positive depth.
// Screen coordinates are in CSS pixels, so picking works at any device scale.
export function projector(center: Position, size: number) {
  const lat = center.latitude * rad;
  const lon = center.longitude * rad;
  const [sl, cl, sp, cp] = [Math.sin(lon), Math.cos(lon), Math.sin(lat), Math.cos(lat)];
  const radius = size * .473;
  return ({ x, y, z }: Vector) => {
    const along = x * sl + z * cl;
    return {
      x: size / 2 + radius * (x * cl - z * sl),
      y: size / 2 + radius * (sp * along - cp * y),
      z: sp * y + cp * along,
    };
  };
}

// Take the short route across the date line, including after multiple drags.
export function turn(from: Position, to: Position, fraction: number): Position {
  const delta = (to.longitude - from.longitude) % 360;
  const distance = delta > 180 ? delta - 360 : delta < -180 ? delta + 360 : delta;
  return {
    latitude: from.latitude + fraction * (to.latitude - from.latitude),
    longitude: from.longitude + fraction * distance,
  };
}

export function visiblePins(
  points: readonly AtlasPoint[], selected: string, project: ReturnType<typeof projector>,
) {
  // Paint dense neighborhoods once at globe scale. Selecting any location
  // through the directory always brings its exact marker to the foreground.
  const pins: Pin[] = [];
  const priority = points.filter(p => p.id === selected || p.edition)
    .sort((a, b) => Number(b.id === selected) - Number(a.id === selected));
  function add(point: AtlasPoint, radius: number) {
    const { x, y, z } = project(vector(point));
    if (z <= 0) return;
    if (pins.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < (p.radius + radius + 3) ** 2)) return;
    pins.push({ point, x, y, radius });
  }
  for (const p of priority) add(p, p.id === selected ? 13 : 6);
  for (const p of points) if (p.id !== selected && !p.edition) add(p, 3);
  return pins;
}

export function nearestPin(pins: Pin[], x: number, y: number, tolerance = 12) {
  let nearest: Pin | undefined;
  let best = tolerance ** 2;
  for (const pin of pins) {
    const distance = (x - pin.x) ** 2 + (y - pin.y) ** 2;
    if (distance <= pin.radius ** 2) return pin;
    if (distance < best) {
      best = distance;
      nearest = pin;
    }
  }
  return nearest;
}
