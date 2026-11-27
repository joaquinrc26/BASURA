export function availableStock(product: { stock: number; variants: Array<{ stock: number }> }): number {
  return product.variants.length
    ? product.variants.reduce((total, variant) => total + variant.stock, 0)
    : product.stock;
}
