// Catch accidental pastes of studio and provider credentials. This is only a
// format check. Owners still review any text they share with a provider.
export function looksLikeCredential(value: string) {
  return /lace_sk_[0-9a-f]{12}_[A-Za-z0-9_-]{43}|\bsk-(?:proj-|ant-)?[a-z0-9_-]{24,}|\b(?:sk_live_|sk_test_|sb_secret_|whsec_)[a-z0-9_-]{16,}/i.test(value);
}
