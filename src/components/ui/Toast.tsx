"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useLocale } from "@/components/LocaleProvider";
import { cn } from "@/lib/utils";

type ToastKind = "success" | "info" | "error";

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastContextValue {
  toast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, kind: ToastKind = "success") => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, kind, message }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        className="fixed top-[88px] right-4 z-[100] flex flex-col gap-3 pointer-events-none"
        aria-live="polite"
        aria-atomic="true"
      >
        {items.map((t) => (
          <ToastRow
            key={t.id}
            item={t}
            onDismiss={() =>
              setItems((prev) => prev.filter((x) => x.id !== t.id))
            }
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastRow({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: () => void;
}) {
  const es = useLocale() === "es";
  const [enter, setEnter] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setEnter(true));
    return () => cancelAnimationFrame(t);
  }, []);

  return (
    <div
      role="status"
      className={cn(
        "pointer-events-auto flex w-[min(340px,calc(100vw-2rem))] items-center gap-4 border border-border border-l-4 bg-ivory py-2 px-4 shadow-md",
        item.kind === "error" ? "border-l-red-600" : "border-l-burgundy",
        "motion-safe:transition-all motion-safe:duration-300",
        enter ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
      )}
    >
      <p className="text-sm text-ink flex-1">
        {item.kind === "error" && <span className="sr-only">Error. </span>}
        {item.message}
      </p>
      <button
        onClick={onDismiss}
        className="min-h-11 text-xs text-burgundy underline underline-offset-4"
        aria-label={es ? "Cerrar aviso" : "Dismiss notification"}
      >
        {es ? "Cerrar" : "Dismiss"}
      </button>
    </div>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
