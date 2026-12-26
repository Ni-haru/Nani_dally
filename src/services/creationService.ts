import type { Database } from '@/database/types';
import type { CreationDraft } from '@/features/creations/types';
import type { CreationRepository, StockUse } from '@/repositories/creationRepository';
import type { MaterialRepository } from '@/repositories/materialRepository';
import type { OrderRepository } from '@/repositories/orderRepository';
import { newId } from '@/utils/id';
import { RuleError } from '@/utils/ruleError';

export function createCreationService(
  db: Database,
  creations: CreationRepository,
  materials: MaterialRepository,
  orders: OrderRepository,
) {
  const moveStock = async (uses: StockUse[], direction: 1 | -1) => {
    for (const { materialId, quantity } of uses) {
      await materials.changeStock(materialId, quantity * direction);
    }
  };

  return {
    list: creations.list,
    get: creations.get,
    setStatus: creations.setStatus,

    /** Saves the creation and takes the materials it uses out of the stock. */
    async create(draft: CreationDraft): Promise<string> {
      const id = newId();
      await db.transaction(async () => {
        await creations.insert(id, draft);
        await moveStock(await creations.stockUses(id), -1);
      });
      return id;
    },

    update: (id: string, draft: CreationDraft) =>
      db.transaction(async () => {
        await moveStock(await creations.stockUses(id), 1);
        await creations.update(id, draft);
        await moveStock(await creations.stockUses(id), -1);
      }),

    async remove(id: string): Promise<void> {
      if ((await orders.countActiveForCreation(id)) > 0) throw new RuleError('creationHasOrder');
      await db.transaction(async () => {
        await moveStock(await creations.stockUses(id), 1);
        await creations.remove(id);
      });
    },
  };
}
