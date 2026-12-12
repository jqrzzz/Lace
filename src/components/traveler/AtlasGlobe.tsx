"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { drawAtlas } from "./atlas-drawing";
import { nearestPin, turn, type AtlasPoint, type Pin, type Position } from "./atlas-projection";
import styles from "./AtlasGlobe.module.css";

type Props = {
  points: readonly AtlasPoint[];
  selectedId: string;
  onSelect: (id: string) => void;
  es: boolean;
};

export default function AtlasGlobe({ points, selectedId, onSelect, es }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const camera = useRef<Position | null>(null);
  const selected = useRef<string | null>(null);
  const choose = useEffectEvent(onSelect);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    const tip = label.current;
    if (!el || !ctx || !tip) return;
    const target = points.find(p => p.id === selectedId);
    const initial = camera.current ?? target ?? { latitude: 22, longitude: -42 };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let center: Position = initial;
    let size = 0;
    let pins: Pin[] = [];
    let hovered: Pin | undefined;
    let frame = 0;
    let drag: { id: number; x: number; y: number; start: Position; moved: boolean } | undefined;

    const draw = () => {
      camera.current = center;
      if (!size) return;
      pins = drawAtlas(ctx, size, center, points, selectedId);
    };
    const resize = () => {
      const width = el.clientWidth;
      const pixels = Math.min(1400, Math.round(width * Math.max(1.5, window.devicePixelRatio)));
      if (!width || (width === size && pixels === el.width)) return;
      size = width;
      if (el.width !== pixels || el.height !== pixels) el.width = el.height = pixels;
      ctx.setTransform(pixels / size, 0, 0, pixels / size, 0, 0);
      draw();
    };
    const moveTo = (to: Position) => {
      cancelAnimationFrame(frame);
      hover();
      const from = center;
      const start = performance.now();
      function animate(now: number) {
        const t = motion.matches ? 1 : Math.min(1, Math.max(0, now - start) / 900);
        center = turn(from, to, t * t * (3 - 2 * t));
        draw();
        if (t < 1) frame = requestAnimationFrame(animate);
      }
      if (motion.matches) animate(start);
      else frame = requestAnimationFrame(animate);
    };
    const hover = (pin?: Pin) => {
      if (pin === hovered) return;
      hovered = pin;
      el.style.cursor = pin ? "pointer" : "";
      tip.hidden = !pin;
      if (!pin) return;
      tip.textContent = pin.point.city;
      tip.style.left = Math.max(.25 * size, Math.min(.75 * size, pin.x)) + "px";
      tip.style.top = (pin.y > 75 ? pin.y - 22 : pin.y + 22) + "px";
      tip.style.transform = pin.y > 75 ? "translate(-50%, -100%)" : "translateX(-50%)";
    };
    const hit = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const scale = size / rect.width;
      return nearestPin(pins, (event.clientX - rect.left) * scale, (event.clientY - rect.top) * scale,
        event.pointerType === "touch" ? 22 : 12);
    };
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      cancelAnimationFrame(frame);
      hover();
      el.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: center, moved: false };
    };
    const move = (event: PointerEvent) => {
      if (!drag) return hover(hit(event));
      if (drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      center = {
        longitude: drag.start.longitude - dx * 155 / size,
        latitude: Math.max(-90, Math.min(90, drag.start.latitude + dy * 155 / size)),
      };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const select = (pin?: Pin) => {
      if (!pin) return;
      if (pin.point.id === selectedId) moveTo(pin.point);
      else choose(pin.point.id);
    };
    const up = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return;
      if (!drag.moved) select(hit(event));
      drag = undefined;
    };
    const leave = () => {
      drag = undefined;
      hover();
    };
    const closest = () => {
      return nearestPin(pins, size / 2, size / 2, size);
    };
    const key = (event: KeyboardEvent) => {
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      const step = event.shiftKey ? 3 : 15;
      if (event.key === "Home" && target) moveTo(target);
      else if (event.key === "Enter" || event.key === " ") select(closest());
      else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        cancelAnimationFrame(frame);
        const dx = event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0;
        const dy = event.key === "ArrowUp" ? step : event.key === "ArrowDown" ? -step : 0;
        center = { longitude: center.longitude + dx, latitude: Math.max(-90, Math.min(90, center.latitude + dy)) };
        draw();
        hover(closest());
      } else return;
      event.preventDefault();
    };

    resize();
    if (target && selected.current !== target.id && initial !== target) moveTo(target);
    selected.current = target?.id ?? null;
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    const events = new AbortController();
    el.addEventListener("pointerdown", down, { signal: events.signal });
    el.addEventListener("pointermove", move, { signal: events.signal });
    el.addEventListener("pointerup", up, { signal: events.signal });
    el.addEventListener("pointercancel", leave, { signal: events.signal });
    el.addEventListener("pointerleave", leave, { signal: events.signal });
    el.addEventListener("keydown", key, { signal: events.signal });
    el.addEventListener("blur", leave, { signal: events.signal });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      leave();
      events.abort();
    };
  }, [points, selectedId]);

  return (
    <div className={styles.globe}>
      <canvas ref={canvas} tabIndex={0} role="img"
        aria-label={es
          ? "Globo interactivo. Arrástralo o usa las flechas para girar. Pulsa Enter para elegir el lugar más cercano al centro o Inicio para regresar."
          : "Interactive globe. Drag or use the arrow keys to rotate. Press Enter to choose the place nearest the center or Home to return."} />
      <span ref={label} hidden className={styles.tip} aria-live="polite" />
    </div>
  );
}
