"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { adminFetchJSON } from "@/lib/admin-fetch";

export default function useGiftUpdate(id: string) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  function save(action: "assign" | "mark-delivered" | "review", body: Record<string, string | number | undefined>) {
    if (pending || done) return;
    setError("");
    startTransition(async () => {
      try {
        await adminFetchJSON(`/api/admin/mission/gifts/${id}/${action}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        setDone(true);
        router.refresh();
      } catch {
        setError("We couldn’t confirm the change. Refresh the list before trying again.");
      }
    });
  }

  return { pending, done, error, save };
}
