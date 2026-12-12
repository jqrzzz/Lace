"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  Check,
  DollarSign,
  Loader2,
  Mail,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import type { AdminActor } from "@/lib/admin-auth";
import { adminFetch } from "@/lib/admin-fetch";
import { useAdminActor } from "../AdminContext";

interface Toggles {
  confirm_money_actions: boolean;
  confirm_destructive: boolean;
  daily_briefing_enabled: boolean;
}

interface Profile {
  name: string;
}

export default function SettingsForm() {
  const { actor } = useAdminActor();
  return actor ? <ActorSettings key={actor.id} actor={actor} /> : null;
}

function ActorSettings({ actor }: { actor: AdminActor }) {
  const { applyLocalActor } = useAdminActor();
  const [profile, setProfile] = useState<Profile>({ name: actor.name ?? "" });
  const [toggles, setToggles] = useState<Toggles>({
    confirm_money_actions: actor.confirm_money_actions,
    confirm_destructive: actor.confirm_destructive,
    daily_briefing_enabled: actor.daily_briefing_enabled,
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedProfile, setSavedProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingToggles, setSavingToggles] = useState(false);
  const [savedToggles, setSavedToggles] = useState(false);
  const [togglesError, setTogglesError] = useState<string | null>(null);

  function toggle(key: keyof Toggles) {
    setToggles((d) => ({ ...d, [key]: !d[key] }));
    setSavedToggles(false);
  }

  async function saveProfile() {
    setSavingProfile(true);
    setProfileError(null);
    try {
      const res = await adminFetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: profile.name }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setProfileError(j?.error ?? "Couldn't save your name.");
        return;
      }
      applyLocalActor({
        name: profile.name.trim().length > 0 ? profile.name.trim() : null,
      });
      setSavedProfile(true);
    } catch {
      setProfileError("Connection lost. Refresh to check your profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function saveToggles() {
    setSavingToggles(true);
    setTogglesError(null);
    try {
      const res = await adminFetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toggles),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setTogglesError(j?.error ?? "Couldn't save your settings.");
        return;
      }
      applyLocalActor(toggles);
      setSavedToggles(true);
    } catch {
      setTogglesError("Connection lost. Refresh to check your preferences.");
    } finally {
      setSavingToggles(false);
    }
  }

  return (
    <div className="space-y-8">
      {actor.id === "demo" && <p className="text-sm text-warm-gray">Sample profile · Saving is disabled in the demo.</p>}
      {actor.role === "owner" && (
        <Link href="/admin/connections" className="block bg-burgundy text-white p-5 rounded-2xl">
          <h2 className="text-2xl">AI &amp; connections →</h2>
          <p className="mt-1 text-sm text-white/85">Prepare a private brief, configure ChatGPT or review access keys.</p>
        </Link>
      )}
      <section>
        <h2 className="text-xs uppercase tracking-[0.18em] text-warm-gray mb-3">
          Your profile
        </h2>
        <div className="bg-white rounded-2xl border border-border-light p-5">
          <div className="flex items-start gap-4">
            <span className="w-9 h-9 rounded-xl bg-gold/15 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-gold-dark" />
            </span>
            <div className="flex-1 min-w-0">
              <label className="block">
                <span className="text-sm font-medium text-charcoal block mb-1">
                  Your name
                </span>
                <span className="text-xs text-warm-gray block mb-2">
                  Shows up in the sidebar and on every audit entry so we can
                  see who did what.
                </span>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => {
                    setProfile({ name: e.target.value });
                    setSavedProfile(false);
                  }}
                  placeholder="e.g. Luz Maria"
                  className="w-full max-w-sm px-3 py-2 border border-border rounded-lg text-sm text-charcoal focus:outline-none focus:border-gold"
                />
              </label>
              <p className="text-xs text-warm-gray mt-3">
                Signed in as <span className="font-medium">{actor.email}</span>{" "}
                · {actor.role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-4 pt-4 border-t border-border-light">
            <button
              onClick={saveProfile}
              disabled={savingProfile || actor.id === "demo"}
              className="inline-flex items-center gap-2 px-4 py-2 bg-burgundy text-white text-sm rounded-xl hover:bg-burgundy/90 disabled:opacity-60 transition-colors"
            >
              {savingProfile ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save name
            </button>
            {savedProfile && (
              <span className="inline-flex items-center gap-1.5 text-sm text-emerald-700">
                <Check className="w-4 h-4" /> Saved.
              </span>
            )}
            {profileError && (
              <span className="inline-flex items-center gap-1.5 text-sm text-red-700">
                <AlertCircle className="w-4 h-4" /> {profileError}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Autonomy section */}
      <section>
        <h2 className="text-xs uppercase tracking-[0.18em] text-warm-gray mb-3">
          Owner preferences
        </h2>

        {actor.role !== "owner" ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <p className="text-sm text-amber-900">
              These preferences are owner-only. You&apos;re signed in as{" "}
              <span className="font-medium">{actor.role}</span> — the owner
              can adjust these, or promote your account.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <ToggleCard
                icon={DollarSign}
                title="Always ask me before money goes out"
                description="Vela cannot bypass review for refunds. This preference does not change that rule."
                checked={toggles.confirm_money_actions}
                onToggle={() => toggle("confirm_money_actions")}
              />
              <ToggleCard
                icon={ShieldCheck}
                title="Always ask me before customer-facing changes"
                description="Vela proposals still require review even when this preference is off."
                checked={toggles.confirm_destructive}
                onToggle={() => toggle("confirm_destructive")}
              />
              <ToggleCard
                icon={Mail}
                title="Daily briefing email"
                description="Records your interest in a morning email. No scheduled messages are sent. You can prepare a brief in AI & connections anytime."
                checked={toggles.daily_briefing_enabled}
                onToggle={() => toggle("daily_briefing_enabled")}
              />
            </div>

            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={saveToggles}
                disabled={savingToggles || actor.id === "demo"}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-burgundy text-white text-sm rounded-xl hover:bg-burgundy/90 disabled:opacity-60 transition-colors"
              >
                {savingToggles ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save changes
              </button>
              {savedToggles && (
                <span className="inline-flex items-center gap-1.5 text-sm text-emerald-700">
                  <Check className="w-4 h-4" /> Saved.
                </span>
              )}
              {togglesError && (
                <span className="inline-flex items-center gap-1.5 text-sm text-red-700">
                  <AlertCircle className="w-4 h-4" /> {togglesError}
                </span>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function ToggleCard({
  icon: Icon,
  title,
  description,
  checked,
  onToggle,
}: {
  icon: typeof DollarSign;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-border-light p-5">
      <div className="flex items-start gap-4">
        <span className="w-9 h-9 rounded-xl bg-gold/15 flex items-center justify-center flex-shrink-0">
          <Icon className="w-4 h-4 text-gold-dark" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-charcoal">{title}</p>
          <p className="text-xs text-warm-gray mt-1 leading-relaxed">
            {description}
          </p>
        </div>
        <button
          onClick={onToggle}
          role="switch"
          aria-checked={checked}
          aria-label={title}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
            checked ? "bg-burgundy" : "bg-stone-300"
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              checked ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>
    </div>
  );
}
