import { config, type SupportedCurrency } from '../config.js';
import { getDb } from '../db/database.js';
import { convertFromUsd, roundMoney } from './currencyService.js';

export type ProductCategory = 'hotel' | 'transfer' | 'activity';

export interface MarkupRuleRow {
  id: string;
  name: string;
  scope: 'global' | 'category' | 'destination' | 'supplier' | 'product';
  category: ProductCategory | null;
  destination_id: string | null;
  supplier_id: string | null;
  product_id: string | null;
  markup_type: 'percentage' | 'fixed';
  markup_value: number;
  min_margin_usd: number;
  priority: number;
  valid_from: string | null;
  valid_to: string | null;
  is_active: number;
  description: string | null;
}

export interface AppliedMarkupStep {
  ruleId: string;
  ruleName: string;
  scope: string;
  markupType: 'percentage' | 'fixed';
  markupValue: number;
  addedUsd: number;
}

export interface PriceResult {
  currency: SupportedCurrency;
  netPriceUsd: number;
  markupUsd: number;
  sellingPriceUsd: number;
  taxRate: number;
  taxUsd: number;
  totalUsd: number;
  netPriceDisplay: number;
  markupDisplay: number;
  sellingPriceDisplay: number;
  taxDisplay: number;
  totalDisplay: number;
  appliedRules: AppliedMarkupStep[];
}

export function getDestinationTaxRate(destinationId: string): number {
  const db = getDb();
  const row = db
    .prepare('SELECT tax_rate FROM destinations WHERE id = ?')
    .get(destinationId) as { tax_rate: number } | undefined;
  return row?.tax_rate ?? config.defaultTaxRate;
}

function isRuleValidNow(rule: MarkupRuleRow, travelDate?: string): boolean {
  const checkDate = travelDate ?? new Date().toISOString().slice(0, 10);
  if (rule.valid_from && checkDate < rule.valid_from) return false;
  if (rule.valid_to && checkDate > rule.valid_to) return false;
  return true;
}

function ruleMatches(
  rule: MarkupRuleRow,
  ctx: {
    category: ProductCategory;
    destinationId: string;
    supplierId: string;
    productId: string;
    travelDate?: string;
  }
): boolean {
  if (!rule.is_active || !isRuleValidNow(rule, ctx.travelDate)) return false;

  // Optional category restriction applies across scopes
  if (rule.category && rule.category !== ctx.category) return false;

  switch (rule.scope) {
    case 'global':
      return true;
    case 'category':
      return rule.category === ctx.category;
    case 'destination':
      return rule.destination_id === ctx.destinationId;
    case 'supplier':
      return rule.supplier_id === ctx.supplierId;
    case 'product':
      return rule.product_id === ctx.productId;
    default:
      return false;
  }
}

const SCOPE_SPECIFICITY: Record<MarkupRuleRow['scope'], number> = {
  product: 500,
  supplier: 400,
  destination: 300,
  category: 200,
  global: 100,
};

/**
 * Centralized Pricing & Markup Engine
 * Resolves the highest-specificity matching rule (plus optional additive fixed fee floor).
 * Supports percentage, fixed, destination-based, supplier-based, category-based, and product-based rules.
 */
export function calculatePrice(params: {
  netPriceUsd: number;
  category: ProductCategory;
  destinationId: string;
  supplierId: string;
  productId: string;
  currency: SupportedCurrency;
  travelDate?: string;
  taxRateOverride?: number;
}): PriceResult {
  const db = getDb();
  const rules = db
    .prepare('SELECT * FROM markup_rules WHERE is_active = 1 ORDER BY priority DESC')
    .all() as unknown as MarkupRuleRow[];

  const matching = rules
    .filter((r) =>
      ruleMatches(r, {
        category: params.category,
        destinationId: params.destinationId,
        supplierId: params.supplierId,
        productId: params.productId,
        travelDate: params.travelDate,
      })
    )
    .sort((a, b) => {
      const specDiff = SCOPE_SPECIFICITY[b.scope] - SCOPE_SPECIFICITY[a.scope];
      if (specDiff !== 0) return specDiff;
      return b.priority - a.priority;
    });

  const netUsd = roundMoney(Math.max(0, params.netPriceUsd), 'USD');
  let markupUsd = 0;
  const appliedRules: AppliedMarkupStep[] = [];

  if (matching.length > 0) {
    // Winner-takes-most: apply the most specific rule
    const primary = matching[0];
    let added =
      primary.markup_type === 'percentage'
        ? (netUsd * primary.markup_value) / 100
        : primary.markup_value;
    if (primary.min_margin_usd > 0 && added < primary.min_margin_usd) {
      added = primary.min_margin_usd;
    }
    added = roundMoney(added, 'USD');
    markupUsd = added;
    appliedRules.push({
      ruleId: primary.id,
      ruleName: primary.name,
      scope: primary.scope,
      markupType: primary.markup_type,
      markupValue: primary.markup_value,
      addedUsd: added,
    });
  } else {
    // Fallback default 12% DMC markup if no rules configured
    const added = roundMoney(netUsd * 0.12, 'USD');
    markupUsd = added;
    appliedRules.push({
      ruleId: 'default',
      ruleName: 'Default DMC Margin',
      scope: 'global',
      markupType: 'percentage',
      markupValue: 12,
      addedUsd: added,
    });
  }

  const sellingUsd = roundMoney(netUsd + markupUsd, 'USD');
  const taxRate = params.taxRateOverride ?? getDestinationTaxRate(params.destinationId);
  const taxUsd = roundMoney(sellingUsd * taxRate, 'USD');
  const totalUsd = roundMoney(sellingUsd + taxUsd, 'USD');

  return {
    currency: params.currency,
    netPriceUsd: netUsd,
    markupUsd,
    sellingPriceUsd: sellingUsd,
    taxRate,
    taxUsd,
    totalUsd,
    netPriceDisplay: convertFromUsd(netUsd, params.currency),
    markupDisplay: convertFromUsd(markupUsd, params.currency),
    sellingPriceDisplay: convertFromUsd(sellingUsd, params.currency),
    taxDisplay: convertFromUsd(taxUsd, params.currency),
    totalDisplay: convertFromUsd(totalUsd, params.currency),
    appliedRules,
  };
}

export interface PromoValidationResult {
  valid: boolean;
  code: string;
  title?: string;
  description?: string;
  discountUsd: number;
  message: string;
}

export function evaluatePromoCode(
  rawCode: string,
  items: Array<{ category: ProductCategory; sellingPriceUsd: number }>
): PromoValidationResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, code, discountUsd: 0, message: 'Enter a promo code.' };
  }
  const db = getDb();
  const promo = db
    .prepare('SELECT * FROM promo_codes WHERE UPPER(code) = ?')
    .get(code) as
    | {
        id: string;
        code: string;
        title: string;
        description: string;
        discount_type: 'percentage' | 'fixed';
        discount_value: number;
        max_discount_usd: number | null;
        min_spend_usd: number;
        applicable_category: ProductCategory | null;
        usage_limit: number;
        used_count: number;
        valid_from: string;
        valid_to: string;
        is_active: number;
      }
    | undefined;

  if (!promo || !promo.is_active) {
    return { valid: false, code, discountUsd: 0, message: 'Promo code is invalid or inactive.' };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (today < promo.valid_from || today > promo.valid_to) {
    return { valid: false, code, discountUsd: 0, message: 'Promo code has expired or is not yet valid.' };
  }
  if (promo.used_count >= promo.usage_limit) {
    return { valid: false, code, discountUsd: 0, message: 'Promo code usage limit has been reached.' };
  }

  const eligibleItems = promo.applicable_category
    ? items.filter((i) => i.category === promo.applicable_category)
    : items;

  if (eligibleItems.length === 0) {
    return {
      valid: false,
      code,
      discountUsd: 0,
      message: `This code only applies to ${promo.applicable_category} bookings.`,
    };
  }

  const eligibleSubtotal = eligibleItems.reduce((sum, i) => sum + i.sellingPriceUsd, 0);
  if (eligibleSubtotal < promo.min_spend_usd) {
    return {
      valid: false,
      code,
      discountUsd: 0,
      message: `Minimum spend of $${promo.min_spend_usd.toFixed(0)} required for ${promo.code}.`,
    };
  }

  let discount =
    promo.discount_type === 'percentage'
      ? (eligibleSubtotal * promo.discount_value) / 100
      : promo.discount_value;

  if (promo.max_discount_usd && discount > promo.max_discount_usd) {
    discount = promo.max_discount_usd;
  }
  discount = roundMoney(Math.min(discount, eligibleSubtotal), 'USD');

  return {
    valid: true,
    code: promo.code,
    title: promo.title,
    description: promo.description,
    discountUsd: discount,
    message: `${promo.code} applied — you saved $${discount.toFixed(2)}`,
  };
}
