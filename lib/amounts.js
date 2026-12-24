// What a dollar figure on a settlement page actually is. A cap on documented losses, an estimated
// cash payment and the whole fund are three different things, and showing one as another is how a
// person ends up with the wrong payout (board item raac011dbed, 2026-12-24).
export function firstMoney(s) {
  const m = String(s).match(/\$\s?([\d,]+(?:\.\d+)?)\s*(million|billion|[MB]\b)?/i);
  if (!m) return null;
  const v = Number(m[1].replace(/,/g, ""));
  const mult = !m[2] ? 1 : /^b/i.test(m[2]) ? 1e9 : 1e6;
  return Math.round(v * mult * 100) / 100;
}

export function firstCount(s) {
  const t = String(s).replace(/\$\s?[\d,.]+(\s*(million|billion))?/gi, "");
  const mil = t.match(/(\d+(?:\.\d+)?)\s*million/i);
  if (mil) return Math.round(Number(mil[1]) * 1e6);
  const m = t.match(/\d{1,3}(?:,\d{3})+|\d{4,}/);
  return m ? Number(m[0].replace(/,/g, "")) : null;
}

// The amount as it is printed: "$1,000", "$24.50".
export function amountPattern(n) {
  const whole = Math.trunc(n), cents = Math.round((n - whole) * 100);
  return new RegExp("\\$\\s?" + whole.toLocaleString("en-US").replace(/,/g, ",?") + (cents ? "\\." + String(cents).padStart(2, "0") : "(\\.\\d{2})?") + "(?!\\d)");
}

const EST = /estimat|expected|approximat|anticipat/i;
const CAP = /up to|maximum|\bcap(ped)?\b|not (to )?exceed|no more than/i;

// "maximum": the most one person can be paid. "estimate": what the settlement expects to pay.
// "stated amount": a flat figure the settlement names.
export function amountIs(b) {
  if (b.max_usd == null) return null;
  if (EST.test(b.quote) || EST.test(b.summary)) return "estimate";
  if (CAP.test(b.quote) || b.type === "documented_losses") return "maximum";
  return "stated amount";
}

// Some settlements have no fund, only a ceiling on what the company will pay in total.
export const fundIs = (s) => s.fund_total_usd == null ? null : CAP.test(s.fund_total_quote || "") ? "most the company will pay in total" : "total fund";

const CASH = new Set(["documented_losses", "lost_time", "cash_payment", "statutory_subclass_payment", "other"]);
export const WHAT_FOR = { documented_losses: "documented losses", lost_time: "time spent", cash_payment: "cash payment", statutory_subclass_payment: "payment for some class members only", other: "other payment" };

// The benefit behind the headline figure (max_cash_usd).
export function topCash(s) {
  const hits = s.benefits.filter((b) => CASH.has(b.type) && b.max_usd != null && b.max_usd === s.max_cash_usd);
  if (!hits.length) return null;
  const b = hits.find((x) => amountIs(x) === "maximum") || hits[0];
  return { amount_is: amountIs(b), paid_for: WHAT_FOR[b.type], needs_documents: b.needs_documents };
}

// A payment for losses whose limit we could not read: the headline figure may not be the most.
export const uncappedLosses = (s) => s.benefits.some((b) => b.type === "documented_losses" && b.max_usd == null);
