import { z } from "zod";

export const checkoutResponseSchema = z.object({
  items: z.array(z.object({
    productId: z.string(),
    variantId: z.string().nullable(),
    name: z.string(),
    variantName: z.string().optional(),
    quantity: z.number().int().positive(),
    originalPriceCents: z.number().int().nonnegative(),
    unitPriceCents: z.number().int().nonnegative(),
    discountPercent: z.number().int().min(0).max(100),
  })).min(1),
  couponCode: z.string().nullable(),
});
