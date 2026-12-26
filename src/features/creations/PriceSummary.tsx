import { useTranslation } from 'react-i18next';

import { AmountFact } from '@/components/Amount';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Divider } from '@/components/Section';
import type { MinorUnits } from '@/utils/money';

import type { PriceBreakdown } from './pricing';

/** What the piece costs her to make. */
export function CostSummary({
  breakdown,
  laborMinor,
}: {
  breakdown: PriceBreakdown;
  laborMinor: MinorUnits;
}) {
  const { t } = useTranslation();
  return (
    <Card>
      <AmountFact label={t('pricing.materials')} amount={breakdown.materialsMinor} />
      <AmountFact label={t('pricing.extras')} amount={breakdown.extrasMinor} />
      <AmountFact label={t('pricing.labor')} amount={laborMinor} />
      <Divider />
      <AmountFact strong label={t('pricing.production')} amount={breakdown.productionMinor} />
    </Card>
  );
}

/** What the client pays and what is left for her. */
export function PriceSummary({ breakdown }: { breakdown: PriceBreakdown }) {
  const { t } = useTranslation();
  const { finalPriceMinor, clientPaysMinor, profitMinor } = breakdown;
  if (finalPriceMinor === null || clientPaysMinor === null || profitMinor === null) {
    return <AppText>{t('pricing.noPrice')}</AppText>;
  }
  return (
    <Card>
      <AmountFact label={t('pricing.final')} amount={finalPriceMinor} />
      {clientPaysMinor !== finalPriceMinor ? (
        <AmountFact label={t('pricing.clientPays')} amount={clientPaysMinor} />
      ) : null}
      <Divider />
      <AmountFact
        strong
        label={profitMinor < 0 ? t('pricing.loss') : t('pricing.profit')}
        amount={Math.abs(profitMinor)}
      />
    </Card>
  );
}
