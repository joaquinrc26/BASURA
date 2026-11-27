import { describe, expect, it } from "vitest";
import { defaultFirstShowGallery, defaultGallery, firstShowGallerySchema, gallerySchema } from "./gallery";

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
});
