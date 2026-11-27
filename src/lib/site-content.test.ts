import { describe, expect, it } from "vitest";
import { defaultSiteContent, parseSiteContent, siteContentSchema } from "./site-content";

describe("editable site content", () => {
  it("provides valid fallback copy for all editable fields", () => {
    expect(siteContentSchema.safeParse(defaultSiteContent).success).toBe(true);
  });

  it("rejects empty or overly long headings", () => {
    expect(siteContentSchema.safeParse({
      ...defaultSiteContent,
      catalogTitle: "",
    }).success).toBe(false);
    expect(siteContentSchema.safeParse({
      ...defaultSiteContent,
      catalogTitle: "x".repeat(101),
    }).success).toBe(false);
  });

  it("preserves previously saved text when new capsule fields are missing", () => {
    const { prohibidoEyebrow, prohibidoTitle, prohibidoDescription, ...oldContent } = defaultSiteContent;
    expect(parseSiteContent({ ...oldContent, catalogTitle: "Título personalizado" })).toMatchObject({
      catalogTitle: "Título personalizado",
      prohibidoEyebrow,
      prohibidoTitle,
      prohibidoDescription,
    });
  });

  it("rejects invalid stored content instead of silently replacing it", () => {
    expect(() => parseSiteContent({ catalogTitle: "" })).toThrow();
    expect(() => parseSiteContent(null)).toThrow();
  });
});
