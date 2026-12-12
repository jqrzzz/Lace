"use client";

// AdminProvider — receives the server-validated actor as initial
// state (passed from src/app/admin/layout.tsx), keeps it fresh, and
// exposes useAdminActor() to children. Sidebar count badges live
// here too so a single context drives every admin page.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { adminFetch, adminFetchJSON } from "@/lib/admin-fetch";
import type { AdminActor } from "@/lib/admin-auth";

export interface AdminCounts {
  approvals_pending: number;
  inbox_new: number;
  mission_pending: number;
}

interface AdminContextValue {
  actor: AdminActor | null;
  counts: AdminCounts;
  countsUnavailable: boolean;
  /** Re-fetch /api/admin/me — call after settings change. */
  refresh: () => Promise<void>;
  /** Re-fetch /api/admin/counts — call after an action that changes a queue. */
  refreshCounts: () => Promise<void>;
  /** Optimistically update local state (settings form uses this). */
  applyLocalActor: (patch: Partial<AdminActor>) => void;
}

const EMPTY_COUNTS: AdminCounts = {
  approvals_pending: 0,
  inbox_new: 0,
  mission_pending: 0,
};

const AdminContext = createContext<AdminContextValue>({
  actor: null,
  counts: EMPTY_COUNTS,
  countsUnavailable: false,
  refresh: async () => {},
  refreshCounts: async () => {},
  applyLocalActor: () => {},
});

export function AdminProvider({
  initialActor,
  children,
}: {
  initialActor: AdminActor;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [actor, setActor] = useState<AdminActor>(initialActor);
  const [counts, setCounts] = useState<AdminCounts>(EMPTY_COUNTS);

  const [countsUnavailable, setCountsUnavailable] = useState(false);
  const request = useRef(0);

  const refreshCounts = useCallback(async () => {
    if (initialActor.id === "demo") return;
    // A request from before an approval shouldn't overwrite a newer count.
    const current = ++request.current;
    try {
      const { data } = await adminFetchJSON<{ counts: AdminCounts }>("/api/admin/counts");
      if (current === request.current) {
        setCounts(data.counts);
        setCountsUnavailable(false);
      }
    } catch {
      if (current === request.current) {
        setCounts(EMPTY_COUNTS);
        setCountsUnavailable(true);
      }
    }
  }, [initialActor.id]);

  const refresh = useCallback(async () => {
    const res = await adminFetch("/api/admin/me");
    if (!res.ok) return;
    const json = await res.json().catch(() => null);
    if (json?.data?.actor) setActor(json.data.actor as AdminActor);
  }, []);

  useEffect(() => {
    // Refresh after navigation and on returning to the console.
    const reload = () => void refreshCounts();
    reload();
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [pathname, refreshCounts]);

  const applyLocalActor = useCallback((patch: Partial<AdminActor>) => {
    setActor((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <AdminContext.Provider
      value={{ actor, counts, countsUnavailable, refresh, refreshCounts, applyLocalActor }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdminActor() {
  return useContext(AdminContext);
}
