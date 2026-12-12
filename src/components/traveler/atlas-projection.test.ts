import { describe, expect, it } from "vitest";
import { nearestPin, projector, turn, vector, visiblePins, type AtlasPoint } from "./atlas-projection";

const gdl: AtlasPoint = { id: "edition", city: "Guadalajara", latitude: 20.67, longitude: -103.35, edition: "01" };
const church = { ...gdl, id: "church", edition: undefined, latitude: 20.69 };
const bogota: AtlasPoint = { id: "bogota", city: "Bogotá", latitude: 4.61, longitude: -74.08, edition: "04" };
const manila: AtlasPoint = { id: "manila", city: "Manila", latitude: 14.6, longitude: 120.98, edition: "02" };
const points = [church, gdl, manila, bogota];

describe("Traveler globe", () => {
  it("centers the chosen point with north up and east to the right", () => {
    const project = projector(gdl, 500);
    const center = project(vector(gdl));
    expect(center.x).toBeCloseTo(250);
    expect(center.y).toBeCloseTo(250);
    expect(center.z).toBeCloseTo(1);
    expect(project(vector(church)).y).toBeLessThan(center.y);
    expect(project(vector(bogota)).x).toBeGreaterThan(center.x);
    expect(project(vector(manila)).z).toBeLessThan(0);
  });

  it("takes the shortest turn from either side of the date line after repeated drags", () => {
    const start = { latitude: 30, longitude: 900 - 2 };
    const end = { latitude: -30, longitude: -178 };
    expect(turn(start, end, .5)).toEqual({ latitude: 0, longitude: 900 });
    expect(turn(end, start, .5)).toEqual({ latitude: 0, longitude: -180 });
    expect(projector(end, 320)(vector(turn(start, end, 1))).z).toBeCloseTo(1);
  });

  it("gives priority to a selected church, then editions, and hides places on the far side", () => {
    const project = projector(gdl, 400);
    expect(visiblePins(points, bogota.id, project).map(pin => pin.point.id)).toEqual(["bogota", "edition"]);
    expect(visiblePins(points, church.id, project).map(pin => pin.point.id)).toEqual(["church", "bogota"]);
    expect(visiblePins(points, gdl.id, project).map(pin => pin.point.id)).toEqual(["edition", "bogota"]);
    expect(points[0]).toBe(church);
  });

  it("picks visible markers in CSS coordinates and leaves empty sea for dragging", () => {
    const pins = visiblePins(points, gdl.id, projector(gdl, 400));
    const { x, y } = pins[1];
    expect(nearestPin(pins, 200, 200)?.point).toBe(gdl);
    expect(nearestPin(pins, x, y + 16)).toBeUndefined();
    expect(nearestPin(pins, x, y + 16, 22)?.point).toBe(bogota);
    expect(nearestPin(pins, 0, 0)).toBeUndefined();
    expect(nearestPin([], 200, 200)).toBeUndefined();
  });
});
