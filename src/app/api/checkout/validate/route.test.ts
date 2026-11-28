import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findMany: vi.fn(), getDiscounts: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { product: { findMany: mocks.findMany } } }));
vi.mock("@/lib/discounts-data", () => ({ getDiscounts: mocks.getDiscounts }));

import { POST } from "./route";

const product = { id: "p1", name: "Prenda", priceCents: 10000, stock: 3, variants: [] };
const discounts = {
  automatic: [{ productId: "p1", percent: 15 }],
  coupons: [{ id: "19e54f28-6db4-4ba8-bb53-bbf437aa182b", code: "PROMO20", percent: 20, active: true, productIds: ["p1"] }],
};

function request(couponCode?: string) {
  return new Request("http://localhost/api/checkout/validate", {
    method: "POST",
    body: JSON.stringify({ items: [{ productId: "p1", variantId: null, quantity: 2 }], ...(couponCode ? { couponCode } : {}) }),
  });
}

describe("checkout discount validation", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "test");
    mocks.findMany.mockResolvedValue([product]);
    mocks.getDiscounts.mockResolvedValue(discounts);
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

  it("uses server prices and the best eligible discount", async () => {
    const response = await POST(request("promo20"));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      couponCode: "PROMO20",
      items: [{ productId: "p1", quantity: 2, originalPriceCents: 10000, unitPriceCents: 8000, discountPercent: 20 }],
    });
    const automatic = await POST(request());
    expect(await automatic.json()).toMatchObject({ couponCode: null, items: [{ unitPriceCents: 8500, discountPercent: 15 }] });
  });

  it("rejects invalid codes and unavailable stock", async () => {
    const invalid = await POST(request("INVALIDO"));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toMatchObject({ error: expect.stringMatching(/código no es válido/) });
    mocks.findMany.mockResolvedValue([{ ...product, stock: 1 }]);
    const unavailable = await POST(request("PROMO20"));
    expect(unavailable.status).toBe(409);
  });
});
