import { config, CURRENCY_SYMBOLS, FX_RATES_FROM_USD } from '../config.js';
export function normalizeCurrency(input) {
    const upper = (input ?? '').toUpperCase().trim();
    if (config.supportedCurrencies.includes(upper)) {
        return upper;
    }
    return config.defaultCurrency;
}
export function getFxRate(currency) {
    return FX_RATES_FROM_USD[currency] ?? 1.0;
}
export function roundMoney(value, currency = 'USD') {
    if (currency === 'JPY') {
        return Math.round(value);
    }
    return Math.round((value + Number.EPSILON) * 100) / 100;
}
export function convertFromUsd(amountUsd, toCurrency) {
    return roundMoney(amountUsd * getFxRate(toCurrency), toCurrency);
}
export function convertToUsd(amount, fromCurrency) {
    const rate = getFxRate(fromCurrency);
    return roundMoney(amount / rate, 'USD');
}
export function formatPrice(amount, currency) {
    const sym = CURRENCY_SYMBOLS[currency];
    const digits = currency === 'JPY' ? 0 : 2;
    return `${sym}${amount.toLocaleString('en-US', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    })}`;
}
export function getSupportedCurrencies() {
    return config.supportedCurrencies.map((code) => ({
        code,
        symbol: CURRENCY_SYMBOLS[code],
        rateFromUsd: FX_RATES_FROM_USD[code],
    }));
}
//# sourceMappingURL=currencyService.js.map