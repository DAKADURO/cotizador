import { Distributor, Project, BUSINESS_CONFIG } from "@shared/schema";

export interface DiscountContext {
  distributor: Distributor;
  project?: Project | null;
  isPrepaid?: boolean;
}

export interface DiscountBreakdown {
  baseDiscountPercent: number;
  projectBonusPercent: number;
  prepayBonusPercent: number;
  totalDiscountPercent: number;
}

export function calculateDiscountBreakdown(ctx: DiscountContext): DiscountBreakdown {
  const role = ctx.distributor.role as string;
  const isVip = role === "distributor_vip";

  const baseDiscountPercent =
    isVip && ctx.distributor.vipDiscountPercent
      ? parseFloat(ctx.distributor.vipDiscountPercent)
      : BUSINESS_CONFIG.BASE_DISCOUNT_PERCENT;

  const hasActiveProject =
    ctx.project && ctx.project.status === "active" && new Date(ctx.project.protectionExpiresAt) > new Date();

  const projectBonusPercent = hasActiveProject ? BUSINESS_CONFIG.PROJECT_BONUS_PERCENT : 0;
  const prepayBonusPercent = ctx.isPrepaid ? BUSINESS_CONFIG.PREPAY_BONUS_PERCENT : 0;

  let totalDiscountPercent = baseDiscountPercent + projectBonusPercent + prepayBonusPercent;
  totalDiscountPercent = Math.min(totalDiscountPercent, BUSINESS_CONFIG.MAX_DISCOUNT_PERCENT);

  return {
    baseDiscountPercent,
    projectBonusPercent,
    prepayBonusPercent,
    totalDiscountPercent,
  };
}

export function calculateCostPrice(listPrice: number, discountPercent: number): number {
  return listPrice * (1 - discountPercent / 100);
}

export function calculateSalePrice(costPrice: number, marginPercent: number): number {
  const clampedMargin = Math.max(
    BUSINESS_CONFIG.MIN_MARGIN_PERCENT,
    Math.min(marginPercent, BUSINESS_CONFIG.MAX_MARGIN_PERCENT),
  );
  return costPrice * (1 + clampedMargin / 100);
}

export function validateMargin(marginPercent: number): { valid: boolean; clamped: number } {
  const clamped = Math.max(
    BUSINESS_CONFIG.MIN_MARGIN_PERCENT,
    Math.min(marginPercent, BUSINESS_CONFIG.MAX_MARGIN_PERCENT),
  );
  return {
    valid: marginPercent >= BUSINESS_CONFIG.MIN_MARGIN_PERCENT && marginPercent <= BUSINESS_CONFIG.MAX_MARGIN_PERCENT,
    clamped,
  };
}
