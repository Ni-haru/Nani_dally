import type { MinorUnits } from '@/utils/money';

import type { PriceInput } from './types';

export interface PriceBreakdown {
  materialsMinor: MinorUnits;
  extrasMinor: MinorUnits;
  /** Materials + extra costs + labor. */
  productionMinor: MinorUnits;
  /** Selling price after the discount. This is what the piece earns. */
  finalPriceMinor: MinorUnits | null;
  /** What the client pays: the final price plus delivery. */
  clientPaysMinor: MinorUnits | null;
  /**
   * Final price - production cost. Delivery is left out because the client
   * pays it on top and it is handed to whoever delivers.
   */
  profitMinor: MinorUnits | null;
}

const sum = (costs: { costMinor: MinorUnits }[]) =>
  costs.reduce((total, { costMinor }) => total + costMinor, 0);

export function calculatePrice(input: PriceInput): PriceBreakdown {
  const materialsMinor = sum(input.materials);
  const extrasMinor = sum(input.extras);
  const productionMinor = materialsMinor + extrasMinor + input.laborMinor;
  const finalPriceMinor =
    input.sellingPriceMinor === null
      ? null
      : Math.max(0, input.sellingPriceMinor - input.discountMinor);
  return {
    materialsMinor,
    extrasMinor,
    productionMinor,
    finalPriceMinor,
    clientPaysMinor: finalPriceMinor === null ? null : finalPriceMinor + input.deliveryMinor,
    profitMinor: finalPriceMinor === null ? null : finalPriceMinor - productionMinor,
  };
}

/** The price that adds `percent` of profit on top of the production cost. */
export const priceWithMargin = (productionMinor: MinorUnits, percent: number): MinorUnits =>
  Math.round((productionMinor * (100 + percent)) / 100);

/** Cost of using `quantity` of a material, from its average purchase price. */
export const costOfUse = (quantity: number, averageCostMinor: number | null): MinorUnits =>
  Math.round(quantity * (averageCostMinor ?? 0));
