import { z } from "zod";

const percentage = z.number().int().min(1).max(100);
const productIds = z.array(z.string().min(1)).min(1).max(1000)
  .refine((ids) => new Set(ids).size === ids.length, "No se puede repetir una prenda.");

export const discountsSchema = z.object({
  automatic: z.array(z.object({ productId: z.string().min(1), percent: percentage })).max(1000),
  coupons: z.array(z.object({
    id: z.string().uuid(),
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,30}$/),
    percent: percentage,
    productIds,
    active: z.boolean(),
  })).max(100),
}).superRefine((value, ctx) => {
  const productIds = value.automatic.map((entry) => entry.productId);
  const codes = value.coupons.map((entry) => entry.code);
  const ids = value.coupons.map((entry) => entry.id);
  if (new Set(productIds).size !== productIds.length || new Set(codes).size !== codes.length || new Set(ids).size !== ids.length) {
    ctx.addIssue({ code: "custom", message: "No se pueden repetir prendas ni códigos." });
  }
});

export type Discounts = z.infer<typeof discountsSchema>;
export const defaultDiscounts: Discounts = { automatic: [], coupons: [] };

export function discountedPrice(priceCents: number, percent: number) {
  return Math.round(priceCents * (100 - percent) / 100);
}

export function effectiveDiscount(discounts: Discounts, productId: string, code?: string) {
  const automatic = discounts.automatic.find((entry) => entry.productId === productId)?.percent ?? 0;
  const coupon = discounts.coupons.find((entry) => entry.active && entry.code === code && entry.productIds.includes(productId))?.percent ?? 0;
  return Math.max(automatic, coupon);
}

export function couponError(discounts: Discounts, code: string, cartProductIds: string[]) {
  const coupon = discounts.coupons.find((entry) => entry.active && entry.code === code);
  if (!coupon) return "El código no es válido o ya no está activo.";
  if (!cartProductIds.some((id) => coupon.productIds.includes(id))) {
    return "El código no se aplica a las prendas de tu bolsa.";
  }
  return null;
}
