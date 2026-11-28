import { describe, expect, it } from "vitest";
import { defaultFirstShowGallery, defaultGallery, firstShowGallerySchema, gallerySchema, parseSectionedGallery, sectionedGallerySchema } from "./gallery";

describe("editorial gallery", () => {
  const image = {
    url: "https://res.cloudinary.com/example/image/upload/basura/galeria/example.jpg",
    publicId: "basura/galeria/12345678-1234-1234-1234-123456789abc",
    alt: "Foto del taller",
  };

  it("accepts an empty gallery and editable images", () => {
    expect(gallerySchema.safeParse(defaultGallery).success).toBe(true);
    expect(gallerySchema.safeParse({ ...defaultGallery, images: [image] }).success).toBe(true);
  });

  it("rejects duplicate images and product images", () => {
    expect(gallerySchema.safeParse({ ...defaultGallery, images: [image, image] }).success).toBe(false);
    expect(gallerySchema.safeParse({
      ...defaultGallery,
      images: [{ ...image, publicId: image.publicId.replace("galeria", "productos") }],
    }).success).toBe(false);
  });

  it("keeps the first-show photos separate from the main gallery", () => {
    const showImage = { ...image, publicId: image.publicId.replace("galeria", "primer-desfile") };
    expect(firstShowGallerySchema.safeParse(defaultFirstShowGallery).success).toBe(true);
    expect(firstShowGallerySchema.safeParse({ ...defaultFirstShowGallery, images: [showImage] }).success).toBe(true);
    expect(firstShowGallerySchema.safeParse({ ...defaultFirstShowGallery, images: [image] }).success).toBe(false);
    expect(gallerySchema.safeParse({ ...defaultGallery, images: [showImage] }).success).toBe(false);
    expect(firstShowGallerySchema.safeParse({ ...defaultFirstShowGallery, images: [showImage, showImage] }).success).toBe(false);
  });

  it("preserves old gallery photos and provides the requested sections", () => {
    const gallery = parseSectionedGallery({ ...defaultGallery, title: "Mi galería", images: [image] });
    expect(gallery.title).toBe("Mi galería");
    expect(gallery.sections[0]).toMatchObject({ title: "FOTOS ANTERIORES", images: [image] });
    expect(gallery.sections.slice(1).map((section) => section.id)).toEqual(["capsula-1", "capsula-2", "desfile"]);
    expect(sectionedGallerySchema.safeParse(gallery).success).toBe(true);
    expect(parseSectionedGallery(gallery)).toEqual(gallery);
  });

  it("rejects repeating an image across sections", () => {
    const gallery = parseSectionedGallery({ ...defaultGallery, images: [image] });
    gallery.sections[1].images.push(image);
    expect(sectionedGallerySchema.safeParse(gallery).success).toBe(false);
  });
});
