"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Moon, Search, Store, Sun, X, type LucideIcon } from "lucide-react";
import { PLAYBOOKS } from "@/lib/agent/playbooks";
import { useTheme } from "@/lib/theme";
import { draftFor, draftHref } from "@/app/admin/playbooks/drafts";
import { cn } from "@/lib/utils";

type Destination = { href: string; label: string; icon: LucideIcon };
type Command = {
  label: string;
  icon: LucideIcon;
  hint?: string;
  run: () => void;
};

interface PaletteProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  destinations: Destination[];
  demo: boolean;
  className?: string;
}

export default function CommandPalette({ dialogRef, destinations, demo, className }: PaletteProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const selected = useRef<HTMLButtonElement>(null);

  // Navigation and playbooks only open a destination. Even a saved
  // workflow needs an explicit Send from the chat composer.
  const commands: Command[] = [
    ...destinations.map(({ label, icon, href }) => ({
      label, icon, run: () => router.push(href),
    })),
    { label: "View store", icon: Store, run: () => router.push("/") },
    {
      label: theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
      icon: theme === "dark" ? Sun : Moon,
      run: toggleTheme,
    },
    ...PLAYBOOKS.filter((play) => draftFor(play.id)).map((play) => ({
      label: play.name,
      hint: demo ? "Preview playbook in chat" : "Review playbook in chat",
      icon: BookOpen,
      run: () => router.push(draftHref(play.id)),
    })),
  ];
  const search = query.trim().toLowerCase();
  const matches = commands.filter(({ label, hint }) =>
    [label, hint].some((text) => text?.toLowerCase().includes(search)),
  );

  useEffect(() => {
    selected.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [cursor, query]);

  function choose(command: Command) {
    dialogRef.current?.close();
    command.run();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!matches.length || event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      choose(matches[cursor]);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setCursor((current) => (current + direction + matches.length) % matches.length);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Quick switch"
      className={cn(className, "fixed mx-auto mt-[10dvh] w-[calc(100%-2rem)] max-w-lg max-h-[80dvh] bg-paper text-ink shadow-2xl rounded-xl")}
      onClose={() => {
        setQuery("");
        setCursor(0);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div>
        <div className="flex items-center gap-3 px-4 border-b border-border">
          <Search size={18} className="text-warm-gray" />
          <input
            role="combobox"
            aria-label="Quick switch"
            aria-controls="admin-switch-results"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-activedescendant={matches.length ? `admin-switch-${cursor}` : undefined}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCursor(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Find a page or action"
            className="min-w-0 flex-1 py-4 bg-transparent! text-base sm:text-sm focus:outline-none text-ink placeholder:text-warm-gray"
          />
          <button onClick={() => dialogRef.current?.close()} aria-label="Close quick switch" className="p-3 -mr-3">
            <X size={18} />
          </button>
        </div>
        <div
          id="admin-switch-results"
          role="listbox"
          aria-label="Pages and actions"
          className="max-h-[55dvh] overflow-y-auto overscroll-contain p-2"
        >
          {matches.map((command, index) => (
            <button
              key={command.label}
              role="option"
              id={`admin-switch-${index}`}
              tabIndex={-1}
              aria-selected={cursor === index}
              ref={cursor === index ? selected : undefined}
              onClick={() => choose(command)}
              className="flex items-center gap-3 w-full text-left px-3 min-h-11 rounded-md hover:bg-cream aria-selected:bg-pearl"
            >
              <command.icon size={16} className="text-burgundy shrink-0" />
              <span className="flex-1 text-sm py-2">
                {command.label}
                {command.hint && <span className="block text-xs text-warm-gray">{command.hint}</span>}
              </span>
              {cursor === index && <ArrowRight size={15} className="text-burgundy" />}
            </button>
          ))}
        </div>
        {!matches.length && <p role="status" className="px-5 pb-5 text-sm text-warm-gray">No matches. Try a different search.</p>}
        <p className="hidden sm:block px-5 py-3 text-xs text-warm-gray border-t border-border">
          ↑ ↓ Navigate &nbsp; · &nbsp; Enter to select &nbsp; · &nbsp; Esc to close
        </p>
      </div>
    </dialog>
  );
}
