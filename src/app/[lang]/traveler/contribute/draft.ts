import { contactMessage } from "@/app/api/contact/message";
import { contactErrorEs } from "@/app/[lang]/contact/errorMessage";
import type { Locale } from "@/lib/i18n";

export type ContributionKind = "motif" | "story";

export function contributionInput(data: FormData, kind: ContributionKind) {
  return {
    name: data.get("name"),
    email: data.get("email"),
    traveler: {
      kind,
      church: data.get("church"),
      city: data.get("city"),
      country: data.get("country"),
      note: data.get(kind),
      consent: data.has("consent"),
    },
  };
}

// Keep the API payload stable and translate only the draft the visitor sends.
export function prepareDraft(input: ReturnType<typeof contributionInput>, lang: Locale) {
  const result = contactMessage(input);
  if (result.error !== undefined) {
    return { error: lang === "es" ? contactErrorEs(result.error, 400) : result.error };
  }

  const signature = `\n\n${result.name}\n${result.email}`;
  if (lang === "es" && result.traveler) {
    const { kind, church, city, country } = result.traveler;
    const label = kind === "motif" ? "Propuesta de iglesia" : "Historia de viaje";
    const body = [
      church,
      `${city}, ${country}`,
      "",
      String(input.traveler.note).trim(),
      "",
      "Autorizo únicamente la revisión privada de mi mensaje y el contacto por correo. Pídanme permiso antes de publicarlo o usarlo en un diseño.",
    ].join("\n");
    return { subject: `Colección Viajera · ${label} · ${city}`, body: body + signature };
  }
  return { subject: result.subject, body: result.message + signature };
}
