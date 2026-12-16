/**
 * Normalizes a locally-formatted phone number (e.g. "0712 345 678") into
 * E.164-ish digits-only form (e.g. "255712345678") for WhatsApp/SMS APIs.
 * Defaults to Tanzania's country code since that's what this deployment's
 * guest data uses; override with the DEFAULT_COUNTRY_CODE env var.
 */
export function normalizePhoneNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const countryCode = process.env.DEFAULT_COUNTRY_CODE || "255";

  const digits = raw.replace(/[^\d+]/g, "");
  if (!digits) return null;

  if (digits.startsWith("+")) return digits.slice(1);
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return countryCode + digits.slice(1);
  if (digits.startsWith(countryCode)) return digits;

  // Assume it's already a local subscriber number missing its leading 0.
  return countryCode + digits;
}
