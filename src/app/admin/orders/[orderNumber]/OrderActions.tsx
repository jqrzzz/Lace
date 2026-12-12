"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  Truck,
  Package,
  Receipt,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { ApiClientError } from "@/lib/client";
import { useAdminActor } from "../../AdminContext";
import type { OrderStatus } from "@/lib/lace/types";

interface OrderActionsProps {
  inventoryHold?: boolean;
  incomplete: boolean;
  orderNumber: string;
  status: OrderStatus;
  totalCents: number;
  trackingNumber: string | null;
  carrier: string | null;
  stripeReady: boolean;
}

type Mode = null | "ship" | "track" | "refund";

const FINAL = new Set<OrderStatus>([
  "delivered",
  "cancelled",
  "refunded",
  "failed",
]);

export default function OrderActions({
  inventoryHold,
  incomplete,
  orderNumber,
  status,
  totalCents,
  trackingNumber,
  carrier,
  stripeReady,
}: OrderActionsProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const { actor, refreshCounts } = useAdminActor();
  const [refreshing, startTransition] = useTransition();
  const [saving, setSaving] = useState(false);
  const pending = refreshing || saving;
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const awaiting = status === "paid" || status === "processing";
  const canShip = !inventoryHold && !incomplete && awaiting;
  const canTrack = !inventoryHold && (canShip || status === "shipped");
  const canRefund = (awaiting || status === "shipped" || status === "delivered") && actor?.role === "owner" && stripeReady;

  if (status === "pending") {
    return <p className="p-4 text-sm text-warm-gray">Wait for payment before shipping.</p>;
  }

  if (FINAL.has(status) && !canRefund) {
    return (
      <div className="bg-cream/50 rounded-2xl border border-border-light p-5 text-center">
        <p className="text-sm text-warm-gray">
          {success || "No shipping actions available for this status."}
        </p>
      </div>
    );
  }

  async function submit(
    path: string,
    body: Record<string, unknown>,
    successText: string,
  ) {
    if (pending) return;
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const { data } = await adminFetchJSON<{ effects?: string[] }>(
        `/api/admin/orders/${encodeURIComponent(orderNumber)}/${path}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      setSuccess(data.effects?.[0] || successText);
      setMode(null);
      startTransition(() => router.refresh());
      void refreshCounts();
    } catch (err) {
      setError(err instanceof ApiClientError && err.status
        ? err.message
        : "We couldn’t confirm the update. Refresh this order before trying again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-border-light p-5">
      <div className="flex items-center gap-2 mb-3">
        <h2 className="font-medium text-charcoal text-sm uppercase tracking-wide">
          Order actions
        </h2>
      </div>

      {success && (
        <div role="status" className="mb-3 flex items-start gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-3 py-2 text-sm">
          <Check className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="mb-3 flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 rounded-xl px-3 py-2 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {mode === null && !canShip && !canTrack && !canRefund && (
        <p className="text-sm text-warm-gray">Resolve the packing checks above before shipping.</p>
      )}
      {mode === null && (
        <div className="space-y-2">
          {canShip && (
            <ActionButton
              icon={Truck}
              title="Mark as shipped"
              hint="When the package is on its way."
              onClick={() => setMode("ship")}
              tone="primary"
            />
          )}
          {canTrack && (
            <ActionButton
              icon={Package}
              title={trackingNumber ? "Edit tracking" : "Add tracking number"}
              hint="Save tracking without changing the order status."
              onClick={() => setMode("track")}
            />
          )}
          {canRefund && (
            <ActionButton
              icon={Receipt}
              title="Issue a refund"
              hint="When something went wrong."
              onClick={() => setMode("refund")}
              tone="caution"
            />
          )}
        </div>
      )}

      {((mode === "ship" && canShip) || (mode === "track" && canTrack)) && (
        <ShipmentForm
          shipping={mode === "ship"}
          trackingNumber={trackingNumber}
          initialCarrier={carrier}
          pending={pending}
          onSubmit={(payload) =>
            mode === "ship"
              ? submit("mark-shipped", payload, "Order marked shipped.")
              : submit("add-tracking", payload, "Tracking saved.")
          }
          onCancel={() => setMode(null)}
        />
      )}

      {mode === "refund" && canRefund && (
        <RefundForm
          pending={pending}
          totalCents={totalCents}
          onSubmit={(payload) =>
            submit("refund", payload, "Refund confirmed.")
          }
          onCancel={() => setMode(null)}
        />
      )}
    </div>
  );
}

function ActionButton({
  icon: Icon,
  title,
  hint,
  onClick,
  tone,
}: {
  icon: typeof Truck;
  title: string;
  hint: string;
  onClick: () => void;
  tone?: "primary" | "caution";
}) {
  const toneClass =
    tone === "primary"
      ? "bg-burgundy text-white hover:bg-burgundy/90 border-burgundy"
      : tone === "caution"
        ? "bg-amber-50 text-amber-800 hover:bg-amber-100 border-amber-200"
        : "bg-cream text-charcoal hover:bg-white border-border-light";
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-colors ${toneClass}`}
    >
      <Icon className="w-4 h-4 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p
          className={`text-xs mt-0.5 ${
            tone === "primary"
              ? "text-white/90"
              : tone === "caution"
                ? "text-amber-800"
                : "text-warm-gray"
          }`}
        >
          {hint}
        </p>
      </div>
    </button>
  );
}

function FormShell({
  title,
  children,
  pending,
  onCancel,
  submitText,
  submitTone = "primary",
  valid = true,
}: {
  title: string;
  children: React.ReactNode;
  pending: boolean;
  onCancel: () => void;
  submitText: string;
  submitTone?: "primary" | "caution";
  valid?: boolean;
}) {
  return (
    <>
      <div className="text-sm text-charcoal font-medium mb-3">{title}</div>
      {children}
      <div className="flex flex-wrap items-center gap-2 mt-4">
        <button
          type="submit"
          disabled={pending || !valid}
          className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
            submitTone === "caution"
              ? "bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-60"
              : "bg-burgundy text-white hover:bg-burgundy/90 disabled:opacity-60"
          }`}
        >
          {pending && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitText}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="px-4 py-2.5 rounded-xl text-sm text-warm-gray hover:text-charcoal transition-colors"
        >
          Cancel
        </button>
      </div>
    </>
  );
}

function ShipmentForm({
  shipping,
  trackingNumber,
  initialCarrier,
  pending,
  onSubmit,
  onCancel,
}: {
  shipping: boolean;
  trackingNumber: string | null;
  initialCarrier: string | null;
  pending: boolean;
  onSubmit: (p: { tracking_number?: string; carrier?: string }) => void;
  onCancel: () => void;
}) {
  const [tracking, setTracking] = useState(trackingNumber ?? "");
  const [carrier, setCarrier] = useState(initialCarrier?.toLowerCase() ?? "");
  const valid = (shipping && !trackingNumber) || Boolean(tracking.trim());
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid || pending) return;
        onSubmit({
          tracking_number: tracking.trim() || undefined,
          carrier: carrier || undefined,
        });
      }}
    >
      <FormShell
        title={shipping ? "Mark this order shipped?" : "Shipment tracking"}
        pending={pending}
        valid={valid}
        onCancel={onCancel}
        submitText={shipping ? "Mark shipped" : "Save tracking"}
      >
        {shipping && (
          <p className="text-xs text-warm-gray mb-3">
            Confirm the recipient and package contents before marking this order shipped.
          </p>
        )}
        <Field label={shipping && !trackingNumber ? "Tracking number (optional)" : "Tracking number"}>
          <input
            value={tracking}
            onChange={(e) => setTracking(e.target.value)}
            maxLength={120}
            placeholder="Enter tracking number"
            className="bg-paper w-full px-3 py-2 border border-border rounded-lg text-sm text-charcoal"
          />
        </Field>
        <Field label="Carrier">
          <select
            value={carrier}
            onChange={(e) => setCarrier(e.target.value)}
            className="w-full px-3 py-2 border border-border rounded-lg text-sm text-charcoal bg-paper"
          >
            {!initialCarrier && <option value="">Choose later</option>}
            <option value="usps">USPS</option>
            <option value="ups">UPS</option>
            <option value="fedex">FedEx</option>
            <option value="dhl">DHL</option>
            <option value="other">Other</option>
          </select>
        </Field>
      </FormShell>
    </form>
  );
}

function RefundForm({
  pending,
  totalCents,
  onSubmit,
  onCancel,
}: {
  pending: boolean;
  totalCents: number;
  onSubmit: (p: { request_id: string; amount_cents?: number; reason: string }) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const attempt = useRef<string | null>(null);
  const dollars = amount.trim();
  const cents =
    dollars === "" ? undefined : Math.round(Number(dollars) * 100);
  const amountOk =
    cents === undefined || (/^\d+(?:\.\d{1,2})?$/.test(dollars) && Number.isFinite(cents) && cents > 0 && cents <= totalCents);
  const canSubmit = reason.trim().length > 0 && amountOk;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!canSubmit || pending) return;
        // Keep one identifier through network retries until the dialog closes.
        attempt.current ??= crypto.randomUUID();
        onSubmit({
          request_id: attempt.current,
          amount_cents: cents,
          reason: reason.trim(),
        });
      }}
    >
      <FormShell
        title="Issue a refund?"
        pending={pending}
        valid={canSubmit}
        onCancel={onCancel}
        submitText={cents ? `Refund $${(cents / 100).toFixed(2)}` : "Refund in full"}
        submitTone="caution"
      >
        <p className="text-xs text-warm-gray mb-3">
          Leave the amount blank for a full refund of $
          {(totalCents / 100).toFixed(2)}.
        </p>
        <p className="text-xs text-warm-gray mb-3">
          Check Stripe for earlier or pending refunds first. Review returned stock and matched gifts separately.
        </p>
        <Field label="Amount in dollars (optional)">
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={`Up to ${(totalCents / 100).toFixed(2)}`}
            inputMode="decimal" autoComplete="off"
            className="w-full px-3 py-2 border border-border rounded-lg text-sm text-charcoal focus:outline-none focus:border-gold"
          />
          {!amountOk && (
            <p className="text-xs text-red-700 mt-1">
              Amount must be between $0.01 and $
              {(totalCents / 100).toFixed(2)}.
            </p>
          )}
        </Field>
        <Field label="What went wrong?">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="A short note for our records — the customer won't see this."
            className="w-full px-3 py-2 border border-border rounded-lg text-sm text-charcoal focus:outline-none focus:border-gold"
          />
        </Field>
      </FormShell>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block mb-3">
      <span className="text-xs text-warm-gray block mb-1">{label}</span>
      {children}
    </label>
  );
}
