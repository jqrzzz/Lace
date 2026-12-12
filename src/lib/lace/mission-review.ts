import { z } from "zod";
import { looksLikeCredential } from "@/lib/agent/sensitive";

const revision = z.number().int().nonnegative().max(2147483646);
const reference = z.string().trim().regex(/^[a-z][a-z0-9._/-]{2,63}$/i)
  .refine(value => !looksLikeCredential(value));
const safeText = (max: number) => z.string().trim().min(1).max(max)
  .refine(value => !looksLikeCredential(value) && !/(@|https?:\/\/|www\.|\p{Cc}|\d(?:[ .()-]*\d){6})/iu.test(value));
const city = safeText(80);
const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);
const story = safeText(400).nullable();

export const decisionSchema = z.discriminatedUnion("decision", [
  z.strictObject({ decision: z.literal("dispatch"), revision: z.literal(0) }),
  z.strictObject({ decision: z.literal("verify"), revision, reference, confirmed: z.literal(true) }),
  z.strictObject({ decision: z.literal("publish"), revision, city, country: city, latitude, longitude, story,
    consent: z.literal(true), checked: z.literal(true) }),
  z.strictObject({ decision: z.literal("withdraw"), revision }),
  z.strictObject({ decision: z.literal("revoke"), revision }),
]);

export const reviewSchema = z.object({
  gift_id: z.string(), revision, proof_reference: reference.nullable(),
  verified_at: z.string().nullable(), published_at: z.string().nullable(),
  city: city.nullable(), country: city.nullable(), latitude: latitude.nullable(), longitude: longitude.nullable(),
  public_story: story,
});
export type Review = z.infer<typeof reviewSchema>;
export type Decision = z.infer<typeof decisionSchema>;

export function demoReview(id: string, current: Review | null, input: Exclude<Decision, { decision: "dispatch" }>): Review {
  const now = new Date().toISOString();
  const cleared = {
    gift_id: id, revision: input.revision + 1, proof_reference: null, verified_at: null,
    published_at: null, city: null, country: null, latitude: null, longitude: null, public_story: null,
  };
  if (input.decision === "revoke") return cleared;
  if (input.decision === "verify") return { ...cleared, proof_reference: input.reference, verified_at: now };
  if (!current?.verified_at) throw new Error("Check the delivery evidence first.");
  if (input.decision === "withdraw") return { ...cleared, proof_reference: current.proof_reference, verified_at: current.verified_at };
  return { ...current, revision: input.revision + 1, published_at: now,
    city: input.city, country: input.country, latitude: input.latitude, longitude: input.longitude, public_story: input.story };
}
