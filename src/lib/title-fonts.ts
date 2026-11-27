import { z } from "zod";

export const titleFontSchema = z.enum([
  "bebas-neue",
  "anton",
  "oswald",
  "archivo-black",
  "rubik-dirt",
  "permanent-marker",
]);

export type TitleFont = z.infer<typeof titleFontSchema>;

export const titleFonts: { value: TitleFont; label: string; style: string }[] = [
  { value: "bebas-neue", label: "Bebas Neue", style: "Condensada y limpia" },
  { value: "anton", label: "Anton", style: "Fuerte y urbana" },
  { value: "oswald", label: "Oswald", style: "Editorial y condensada" },
  { value: "archivo-black", label: "Archivo Black", style: "Moderna y contundente" },
  { value: "rubik-dirt", label: "Rubik Dirt", style: "Desgastada / trash" },
  { value: "permanent-marker", label: "Permanent Marker", style: "Marcador / trash" },
];
