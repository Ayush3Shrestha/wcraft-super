// Currencies the shop can show prices in. Prices are stored in NPR; the
// others are converted for display only. To add one, add its ISO code here
// and in frontend/src/lib/currency.js.
const BASE_CURRENCY = "NPR";
const SUPPORTED_CURRENCIES = ["NPR", "USD", "CNY", "INR", "BTN"];

// Used when no exchange rate source has the currency. The Nepali rupee is
// pegged to the Indian rupee at 1 INR = 1.6 NPR, and the Bhutanese ngultrum
// to the Indian rupee at 1:1, so 1 BTN = 1.6 NPR as well.
const PEGGED_NPR_PER_UNIT = { INR: 1.6, BTN: 1.6 };

// Currencies fixed 1:1 to another: they always take that currency's rate
const SAME_RATE_AS = { BTN: "INR" };

module.exports = { BASE_CURRENCY, SUPPORTED_CURRENCIES, PEGGED_NPR_PER_UNIT, SAME_RATE_AS };
