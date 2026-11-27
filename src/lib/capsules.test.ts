import { describe, expect, it } from "vitest";
import { isCapsule, productPath } from "./capsules";

describe("capsules", () => {
  it("links each product to its own capsule", () => {
    expect(productPath("emparchadas", "campera")).toBe("/emparchadas/campera");
    expect(productPath("prohibido", "campera")).toBe("/prohibido-arrojar-basura/campera");
  });

  it("rejects unknown capsules", () => {
    expect(isCapsule("otra")).toBe(false);
    expect(() => productPath("otra", "campera")).toThrow();
  });
});
