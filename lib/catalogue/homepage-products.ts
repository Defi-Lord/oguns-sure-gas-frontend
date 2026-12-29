type CatalogueProduct = { type: string; isActive: boolean };

/** Refills have a permanent feature; the ordinary shelves never repeat them. */
export function homepageProducts<T extends CatalogueProduct>(products: readonly T[]) {
  const active = products.filter(product => product.isActive);
  return {
    cookingGas: active.find(product => product.type === 'GAS') ?? null,
    otherProducts: active.filter(product => product.type !== 'GAS'),
  };
}
