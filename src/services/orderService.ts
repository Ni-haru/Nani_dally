import type { Database } from '@/database/types';
import { remainingBalance } from '@/features/orders/balance';
import type { OrderDraft, OrderStatus, PaymentDraft } from '@/features/orders/types';
import type { CreationRepository } from '@/repositories/creationRepository';
import type { OrderRepository } from '@/repositories/orderRepository';
import type { DayKey } from '@/utils/date';
import { RuleError } from '@/utils/ruleError';

export function createOrderService(
  db: Database,
  orders: OrderRepository,
  creations: CreationRepository,
) {
  /** Must run inside a transaction. */
  const applyStatus = async (id: string, status: OrderStatus, today: DayKey) => {
    const order = await orders.get(id);
    if (!order) return;
    const delivered = status === 'delivered';
    const deliveredOn = delivered ? (order.deliveredOn ?? today) : null;
    await orders.setStatus(id, status, deliveredOn);
    if (!order.creationId) return;
    // The piece follows its order: handed over means sold, taken back means not.
    const creation = await creations.get(order.creationId);
    if (delivered) await creations.setStatus(order.creationId, 'sold', deliveredOn);
    else if (creation?.status === 'sold' && order.deliveredOn) {
      await creations.setStatus(order.creationId, 'available', null);
    }
  };

  return {
    list: orders.list,
    get: orders.get,

    async create(
      draft: OrderDraft,
      deposit: PaymentDraft | null,
      today: DayKey,
    ): Promise<string> {
      if (deposit && deposit.amountMinor > draft.agreedPriceMinor) {
        throw new RuleError('paymentTooLarge');
      }
      let id = '';
      await db.transaction(async () => {
        id = await orders.insert(draft);
        if (deposit) await orders.addPayment(id, 'deposit', deposit);
        await applyStatus(id, draft.status, today);
      });
      return id;
    },

    async update(id: string, draft: OrderDraft, today: DayKey): Promise<void> {
      const order = await orders.get(id);
      if (order && draft.agreedPriceMinor < order.paidMinor) throw new RuleError('priceBelowPaid');
      await db.transaction(async () => {
        await orders.update(id, draft);
        await applyStatus(id, draft.status, today);
      });
    },

    setStatus: (id: string, status: OrderStatus, today: DayKey) =>
      db.transaction(() => applyStatus(id, status, today)),

    async addPayment(orderId: string, payment: PaymentDraft): Promise<void> {
      const order = await orders.get(orderId);
      if (!order) throw new Error(`Order ${orderId} does not exist`);
      if (payment.amountMinor > remainingBalance(order)) throw new RuleError('paymentTooLarge');
      await orders.addPayment(orderId, order.payments.length ? 'payment' : 'deposit', payment);
    },

    removePayment: orders.removePayment,

    async remove(id: string): Promise<void> {
      const order = await orders.get(id);
      if (!order) return;
      // Money that was received must stay in the reports.
      if (order.payments.length > 0) throw new RuleError('orderHasPayments');
      await orders.remove(id);
    },
  };
}
