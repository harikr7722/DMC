import { config, CURRENCY_SYMBOLS, FX_RATES_FROM_USD, type SupportedCurrency } from '../config.js';

export function normalizeCurrency(input?: string | null): SupportedCurrency {
  const upper = (input ?? '').toUpperCase().trim();
  if ((config.supportedCurrencies as readonly string[]).includes(upper)) {
    return upper as SupportedCurrency;
  }
  return config.defaultCurrency as SupportedCurrency;
}

export function getFxRate(currency: SupportedCurrency): number {
  return FX_RATES_FROM_USD[currency] ?? 1.0;
}

export function roundMoney(value: number, currency: SupportedCurrency = 'USD'): number {
  if (currency === 'JPY') {
    return Math.round(value);
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function convertFromUsd(amountUsd: number, toCurrency: SupportedCurrency): number {
  return roundMoney(amountUsd * getFxRate(toCurrency), toCurrency);
}

export function convertToUsd(amount: number, fromCurrency: SupportedCurrency): number {
  const rate = getFxRate(fromCurrency);
  return roundMoney(amount / rate, 'USD');
}

export function formatPrice(amount: number, currency: SupportedCurrency): string {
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
