import { useFormat } from '@/hooks/useFormat';
import type { MinorUnits } from '@/utils/money';

import { AppText } from './AppText';
import { Fact } from './Section';
import { StitchedCard } from './StitchedCard';

interface AmountProps {
  label: string;
  amount: MinorUnits;
}

/** The most important number of a page. */
export function AmountCard({ label, amount }: AmountProps) {
  return (
    <StitchedCard>
      <AppText variant="label" color="beige">
        {label}
      </AppText>
      <AmountText amount={amount} light />
    </StitchedCard>
  );
}

/** A large amount, with its value in ryal below. */
export function AmountText({ amount, light = false }: { amount: MinorUnits; light?: boolean }) {
  const { money, ryal } = useFormat();
  return (
    <>
      <AppText
        variant="amount"
        color={light ? 'white' : 'burgundy'}
        adjustsFontSizeToFit
        numberOfLines={1}
      >
        {money(amount)}
      </AppText>
      {ryal(amount) ? <AppText color={light ? 'beige' : 'brown'}>{ryal(amount)}</AppText> : null}
    </>
  );
}

/** One line of a list of amounts. */
export function AmountFact({ amount, ...props }: AmountProps & { strong?: boolean }) {
  const { money, ryal } = useFormat();
  return <Fact {...props} value={money(amount)} detail={ryal(amount)} />;
}
