import type { createClientRepository } from '@/repositories/clientRepository';
import type { OrderRepository } from '@/repositories/orderRepository';
import { RuleError } from '@/utils/ruleError';

export function createClientService(
  clients: ReturnType<typeof createClientRepository>,
  orders: OrderRepository,
) {
  return {
    ...clients,
    async remove(id: string): Promise<void> {
      if ((await orders.countOpenForClient(id)) > 0) throw new RuleError('clientHasOrders');
      await clients.remove(id);
    },
  };
}
