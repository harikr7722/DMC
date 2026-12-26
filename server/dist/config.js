import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const config = {
    port: Number(process.env.PORT ?? 4000),
    nodeEnv: process.env.NODE_ENV ?? 'development',
    jwtSecret: process.env.JWT_SECRET ?? 'solara-dmc-dev-secret-change-in-production-9f8e7d6c5b4a',
    jwtExpiresInSeconds: Number(process.env.JWT_EXPIRES_SECONDS ?? 60 * 60 * 24 * 7),
    dbPath: process.env.DB_PATH ?? path.resolve(__dirname, '../db/solara.sqlite'),
    clientDistPath: path.resolve(__dirname, '../../client/dist'),
    defaultCurrency: 'USD',
    defaultTaxRate: 0.05, // 5% VAT / tourism service tax baseline
    searchCacheTtlSeconds: 180,
    cartExpiryHours: 48,
    abandonedCartThresholdMinutes: 20,
    supportedCurrencies: ['USD', 'EUR', 'GBP', 'AED', 'SGD', 'JPY'],
};
export const FX_RATES_FROM_USD = {
    USD: 1.0,
    EUR: 0.92,
    GBP: 0.79,
    AED: 3.6725,
    SGD: 1.34,
    JPY: 152.5,
};
export const CURRENCY_SYMBOLS = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    AED: 'AED ',
    SGD: 'S$',
    JPY: '¥',
};
//# sourceMappingURL=config.js.map