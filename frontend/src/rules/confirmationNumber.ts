// FR-021: LA-YYMMDD-XXXX, unique among requests in the mock office store (FR-027).
// No runtime imports: the Vercel function in frontend/api/ also uses this file (plan R11, R12).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function ymdInZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "2-digit", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}${get("month")}${get("day")}`;
}

export function newConfirmationNumber(date: Date, existing: string[], timeZone: string, random = Math.random): string {
  const ymd = ymdInZone(date, timeZone);
  const taken = new Set(existing);
  for (;;) {
    let suffix = "";
    for (let i = 0; i < 4; i++) suffix += ALPHABET[Math.floor(random() * ALPHABET.length)];
    const candidate = `LA-${ymd}-${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
}
