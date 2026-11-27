import { describe, expect, it } from "vitest";
import { availableStock } from "./stock";

describe("available stock", () => {
  it("uses the combined stock of variants rather than the unselected variant", () => {
    expect(availableStock({ stock: 0, variants: [{ stock: 0 }, { stock: 1 }] })).toBe(1);
    expect(availableStock({ stock: 5, variants: [{ stock: 0 }] })).toBe(0);
  });

  it("uses product stock when there are no variants", () => {
    expect(availableStock({ stock: 2, variants: [] })).toBe(2);
    expect(availableStock({ stock: 0, variants: [] })).toBe(0);
  });
});
