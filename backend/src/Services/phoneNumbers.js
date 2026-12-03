/**
 * A phone number as WhatsApp wants it: digits with the country code.
 * Nepali numbers typed locally get +977: "9812345678" and "098..." both work.
 * Returns "" when it can't be a real number.
 */
function toWhatsAppNumber(phone) {
  let digits = String(phone || "").replace(/[^\d]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2); // 00977... international prefix
  if (/^0\d{8,10}$/.test(digits)) digits = `977${digits.slice(1)}`; // 0 + local number
  if (/^9\d{9}$/.test(digits)) digits = `977${digits}`; // Nepali mobile without code
  return digits.length >= 11 && digits.length <= 15 ? digits : "";
}

/** "+977 9812345678" for Nepali numbers, "+<digits>" otherwise */
const prettyNumber = (digits) => (!digits ? "" : digits.startsWith("977") ? `+977 ${digits.slice(3)}` : `+${digits}`);

module.exports = { toWhatsAppNumber, prettyNumber };
