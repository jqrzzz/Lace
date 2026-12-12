// Shared with the traveler's local email draft so both routes to the
// studio carry the same information and the same limits.
export const SUPPORT_EMAIL = "hello@lacebylaluz.com";
export const CHURCH_REQUEST = "Church veil request";
export const limits = {
  name: 120,
  email: 200,
  subject: 200,
  message: 5000,
  church: 140,
  city: 80,
  country: 80,
  note: 1200,
};

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const singleLine = (value: string, max: number) =>
  value.length > 0 && value.length <= max && !/[\r\n]/.test(value);

export function contactMessage(input: unknown) {
  if (!input || typeof input !== "object") return { error: "Please fill in the form." };
  const body = input as Record<string, unknown>;
  const name = text(body.name);
  const email = text(body.email);
  if (!singleLine(name, limits.name)) {
    return { error: "Please share your name in up to 120 characters." };
  }
  if (email.length > limits.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please share a valid email address." };
  }

  if ("churchRequest" in body || text(body.subject).toLowerCase() === CHURCH_REQUEST.toLowerCase()) {
    const request = body.churchRequest;
    if (!request || typeof request !== "object" || Array.isArray(request) ||
      Object.keys(body).some(key => !["churchRequest", "name", "email"].includes(key)) ||
      Object.keys(request).some(key => !["church", "city", "country", "quantity", "consent"].includes(key))) {
      return { error: "Use the church request form and include only the requested details." };
    }
    const details = request as Record<string, unknown>;
    const { quantity, consent } = details;
    const church = text(details.church);
    const city = text(details.city);
    const country = text(details.country);
    if (!singleLine(church, limits.church) || !singleLine(city, limits.city) ||
      !singleLine(country, limits.country) ||
      [church, city, country].some(value => !/\p{L}/u.test(value) ||
        /[@<>\p{Cc}]|https?:|www\.|\d(?:[ .()-]*\d){6}|^\d+\s+.*\b(street|st|road|rd|avenue|ave|blvd|drive|lane|calle)\b|\b(calle|avenida|av\.)\s+.*\d/iu.test(value))) {
      return { error: "Include only the church name, city and country. Leave out addresses and contacts." };
    }
    if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 1) {
      return { error: "Enter a whole number of veils greater than zero." };
    }
    if (consent !== true) {
      return { error: "Please confirm that we may review your submission privately." };
    }
    return {
      name, email, subject: CHURCH_REQUEST,
      churchRequest: { church, city, country, quantity, consent },
      message: [
        church, city + ", " + country, "Veils requested · " + quantity, "",
        "Private review and follow-up only. No permission for publication or marketing. No commitment to supply.",
      ].join("\n"),
    };
  }

  if ("traveler" in body) {
    if (!body.traveler || typeof body.traveler !== "object") {
      return { error: "Please add your travel details." };
    }
    const traveler = body.traveler as Record<string, unknown>;
    const { kind, consent } = traveler;
    const church = text(traveler.church);
    const city = text(traveler.city);
    const country = text(traveler.country);
    const note = text(traveler.note);

    if (kind !== "motif" && kind !== "story") {
      return { error: "Choose a church suggestion or a travel story." };
    }
    if (!singleLine(church, limits.church) || !singleLine(city, limits.city) ||
        !singleLine(country, limits.country)) {
      return { error: "Please include the church name, city and country." };
    }
    if (!note || note.length > limits.note) {
      return { error: "Tell us about your idea or trip in up to 1,200 characters." };
    }
    if (consent !== true) {
      return { error: "Please confirm that we may review your submission privately." };
    }

    const label = kind === "motif" ? "Church suggestion" : "Travel story";
    return {
      name,
      email,
      subject: `Traveler Collection · ${label} · ${city}`,
      message: [
        church,
        `${city}, ${country}`,
        "",
        note,
        "",
        "Permission for private review and follow-up only. Please ask before publication or design use.",
      ].join("\n"),
      traveler: { kind, church, city, country, consent },
    };
  }

  const subject = text(body.subject) || "General";
  const message = text(body.message);
  if (!singleLine(subject, limits.subject)) {
    return { error: "Please keep the subject to one line of up to 200 characters." };
  }
  if (!message || message.length > limits.message) {
    return { error: "Please share a message in up to 5,000 characters." };
  }
  return { name, email, subject, message };
}
