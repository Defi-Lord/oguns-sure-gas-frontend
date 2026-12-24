export function gasFirst<
  T extends { type: string; name: string; pricePerUnit: number },
>(products: readonly T[], sort = "name"): T[] {
  return [...products].sort(
    (a, b) =>
      Number(b.type === "GAS") - Number(a.type === "GAS") ||
      (sort === "low"
        ? a.pricePerUnit - b.pricePerUnit
        : sort === "high"
          ? b.pricePerUnit - a.pricePerUnit
          : a.name.localeCompare(b.name)),
  );
}
