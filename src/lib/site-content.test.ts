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

  it("preserves old content and supplies a default title font", () => {
    const { titleFont, ...oldContent } = defaultSiteContent;
    expect(parseSiteContent(oldContent).titleFont).toBe(titleFont);
  });

  it("uses weekly headings without overwriting existing featured text", () => {
    const { weeklyTitle, weeklyEyebrow, ...oldContent } = defaultSiteContent;
    expect(parseSiteContent({ ...oldContent, featuredTitle: "Título anterior" })).toMatchObject({
      featuredTitle: "Título anterior",
      weeklyTitle,
      weeklyEyebrow,
    });
  });

  it("adds the homepage strip to previously saved content", () => {
    const { homeStrip, ...oldContent } = defaultSiteContent;
    expect(parseSiteContent({ ...oldContent, homeTagline: "Texto propio" })).toMatchObject({
      homeTagline: "Texto propio",
      homeStrip,
    });
  });

  it("accepts only supported title fonts", () => {
    expect(siteContentSchema.safeParse({ ...defaultSiteContent, titleFont: "rubik-dirt" }).success).toBe(true);
    expect(siteContentSchema.safeParse({ ...defaultSiteContent, titleFont: "unknown" }).success).toBe(false);
  });
});
