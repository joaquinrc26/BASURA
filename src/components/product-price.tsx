import { discountedPrice } from "@/lib/discounts";
import { formatPrice } from "@/lib/format";

export function ProductPrice({ priceCents, percent }: { priceCents: number; percent: number }) {
  if (!percent) return <>{formatPrice(priceCents)}</>;
  return <><s>{formatPrice(priceCents)}</s>{" "}<strong>{formatPrice(discountedPrice(priceCents, percent))}</strong>{" "}<span className="discount-label">{percent}% OFF</span></>;
}
