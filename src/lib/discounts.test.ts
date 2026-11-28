import { describe, expect, it } from "vitest";
import { couponError, discountsSchema, discountedPrice, effectiveDiscount } from "./discounts";

const discounts = {
  automatic: [{ productId: "a", percent: 15 }],
  coupons: [{ id: "19e54f28-6db4-4ba8-bb53-bbf437aa182b", code: "BASURA20", percent: 20, productIds: ["a", "b"], active: true }],
};

describe("discounts", () => {
  it("uses only the most beneficial eligible percentage", () => {
    expect(effectiveDiscount(discounts, "a", "BASURA20")).toBe(20);
    expect(effectiveDiscount(discounts, "a")).toBe(15);
    expect(effectiveDiscount(discounts, "b", "BASURA20")).toBe(20);
    expect(effectiveDiscount(discounts, "c", "BASURA20")).toBe(0);
    expect(discountedPrice(10005, 20)).toBe(8004);
  });

  it("does not apply disabled coupons", () => {
    expect(effectiveDiscount({ ...discounts, coupons: [{ ...discounts.coupons[0], active: false }] }, "b", "BASURA20")).toBe(0);
  });

  it("rejects unknown, inactive or inapplicable codes", () => {
    expect(couponError(discounts, "INVALIDO", ["a"])).toMatch(/no es válido/);
    expect(couponError({ ...discounts, coupons: [{ ...discounts.coupons[0], active: false }] }, "BASURA20", ["a"])).toMatch(/ya no está activo/);
    expect(couponError(discounts, "BASURA20", ["c"])).toMatch(/no se aplica/);
    expect(couponError(discounts, "BASURA20", ["a", "c"])).toBeNull();
  });

  it("rejects duplicated codes and invalid percentages", () => {
    expect(discountsSchema.safeParse({ ...discounts, coupons: [discounts.coupons[0], { ...discounts.coupons[0], id: "d0752e2f-ae30-43e9-92fa-a856f6ce387a", code: "basura20" }] }).success).toBe(false);
    expect(discountsSchema.safeParse({ ...discounts, automatic: [{ productId: "a", percent: 101 }] }).success).toBe(false);
  });
});
