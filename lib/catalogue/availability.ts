import type { Product } from "@/types/product";
export function availableProductQuantity(
  product: Pick<
    Product,
    "availability" | "availableQuantity" | "colours" | "colourQuantities"
  >,
  colour?: string | null,
) {
  if (
    product.availability !== "IN_STOCK" ||
    !Number.isFinite(product.availableQuantity)
  )
    return 0;
  const aggregate = Math.max(0, product.availableQuantity ?? 0);
  if (!product.colours?.length) return aggregate;
  if (!colour) return 0;
  return Math.min(
    aggregate,
    Math.max(
      0,
      product.colourQuantities?.find((c) => c.colour === colour)?.quantity ?? 0,
    ),
  );
}
