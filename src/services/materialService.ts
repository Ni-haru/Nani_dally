import type { Database } from '@/database/types';
import type { Material, MaterialDraft, PurchaseDraft } from '@/features/materials/types';
import type { ExpenseRepository } from '@/repositories/expenseRepository';
import type { MaterialRepository } from '@/repositories/materialRepository';
import { toTimeKey } from '@/utils/date';

/** A purchase of lace, say, is listed in her expenses under decorations. */
const expenseCategory = (material: Material) => {
  const key = material.categoryKey === 'lace' ? 'decorations' : (material.categoryKey ?? 'other');
  return `business-${key}`;
};

export function createMaterialService(
  db: Database,
  materials: MaterialRepository,
  expenses: ExpenseRepository,
) {
  /** Must run inside a transaction. */
  const recordPurchase = async (materialId: string, purchase: PurchaseDraft) => {
    const material = await materials.get(materialId);
    if (!material) throw new Error(`Material ${materialId} does not exist`);
    const purchaseId = await materials.createPurchase(materialId, purchase);
    await materials.changeStock(materialId, purchase.quantity);
    // The money leaves her purse once, here. Using the material in a creation
    // later is a production cost and never adds another expense.
    if (purchase.addToExpenses) {
      await expenses.create(
        {
          description: material.name,
          amountMinor: purchase.totalMinor,
          spentOn: purchase.purchasedOn,
          spentTime: toTimeKey(new Date()),
          type: 'business',
          categoryId: expenseCategory(material),
          receiptPath: null,
          notes: purchase.supplier,
        },
        purchaseId,
      );
    }
  };

  return {
    list: materials.list,
    get: materials.get,
    update: materials.update,
    remove: materials.remove,
    listPurchases: materials.listPurchases,
    listUses: materials.listUses,

    /** A new material, usually together with its first purchase. */
    async create(draft: MaterialDraft, purchase: PurchaseDraft | null): Promise<string> {
      let id = '';
      await db.transaction(async () => {
        id = await materials.create(draft);
        if (purchase) await recordPurchase(id, purchase);
      });
      return id;
    },

    addPurchase: (materialId: string, purchase: PurchaseDraft) =>
      db.transaction(() => recordPurchase(materialId, purchase)),

    /** Takes back the stock and the expense that came with the purchase. */
    removePurchase: (purchaseId: string) =>
      db.transaction(async () => {
        const purchase = await materials.getPurchase(purchaseId);
        if (!purchase) return;
        await materials.removePurchase(purchaseId);
        await materials.changeStock(purchase.materialId, -purchase.quantity);
        await expenses.removeForPurchase(purchaseId);
      }),
  };
}
