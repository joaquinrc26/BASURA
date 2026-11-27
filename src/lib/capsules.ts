export const capsules = {
  emparchadas: { name: "Emparchadas", path: "/emparchadas" },
  prohibido: { name: "Prohibido arrojar basura", path: "/prohibido-arrojar-basura" },
} as const;

export type Capsule = keyof typeof capsules;

export function isCapsule(value: string): value is Capsule {
  return value === "emparchadas" || value === "prohibido";
}

export function productPath(capsule: string, slug: string) {
  if (!isCapsule(capsule)) throw new Error(`Cápsula desconocida: ${capsule}`);
  return `${capsules[capsule].path}/${encodeURIComponent(slug)}`;
}
