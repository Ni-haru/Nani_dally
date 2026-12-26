export type Rule =
  | 'clientHasOrders'
  | 'creationHasOrder'
  | 'orderHasPayments'
  | 'paymentTooLarge'
  | 'priceBelowPaid'
  | 'purchaseExpense';

/** An action the app refuses on purpose. Its reason is shown to the user. */
export class RuleError extends Error {
  constructor(readonly rule: Rule) {
    super(rule);
    this.name = 'RuleError';
  }
}
