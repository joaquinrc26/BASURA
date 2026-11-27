import { describe, expect, it } from "vitest";
import { defaultGallery, gallerySchema } from "./gallery";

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
});
