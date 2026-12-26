import type { PriceForm } from './schema';

/** Hands the calculator's result to the "new creation" form, once. */
let draft: PriceForm | null = null;

export const keepPriceDraft = (price: PriceForm) => {
  draft = price;
};

export const takePriceDraft = (): PriceForm | null => {
  const taken = draft;
  draft = null;
  return taken;
};
