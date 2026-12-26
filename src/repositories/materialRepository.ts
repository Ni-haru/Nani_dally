import { containing, insertRecord, softDelete, updateRecord } from '@/database/records';
import type { Database, SqlValue } from '@/database/types';
import type {
  Material,
  MaterialDraft,
  MaterialUse,
  Purchase,
  PurchaseDraft,
} from '@/features/materials/types';
import { newId } from '@/utils/id';

const SELECT = `
SELECT m.id, m.name, m.category_id AS categoryId, m.photo_path AS photoPath, m.unit, m.quantity,
  m.notes, c.translation_key AS categoryKey, c.name AS categoryName,
  (SELECT SUM(p.total_minor) / SUM(p.quantity) FROM material_purchases p
   WHERE p.material_id = m.id AND p.deleted_at IS NULL) AS averageCostMinor
FROM materials m LEFT JOIN categories c ON c.id = m.category_id
WHERE m.deleted_at IS NULL`;

const PURCHASE = `
SELECT id, quantity, total_minor AS totalMinor, supplier, purchased_on AS purchasedOn, notes
FROM material_purchases WHERE deleted_at IS NULL`;

export function createMaterialRepository(db: Database) {
  return {
    list(search = ''): Promise<Material[]> {
      const params: SqlValue[] = search.trim() ? [containing(search)] : [];
      const filter = params.length ? "AND m.name LIKE ? ESCAPE '\\'" : '';
      return db.getAll(`${SELECT} ${filter} ORDER BY m.name COLLATE NOCASE`, params);
    },

    get: (id: string) => db.getFirst<Material>(`${SELECT} AND m.id = ?`, [id]),

    async create(draft: MaterialDraft): Promise<string> {
      const id = newId();
      await insertRecord(db, 'materials', { id, ...draft });
      return id;
    },

    update: (id: string, draft: MaterialDraft) => updateRecord(db, 'materials', id, { ...draft }),

    remove: (id: string) => softDelete(db, 'materials', id),

    /** Adds to the stock, or takes from it when `change` is negative. */
    changeStock: (id: string, change: number) =>
      db.run('UPDATE materials SET quantity = ROUND(quantity + ?, 3), updated_at = ? WHERE id = ?', [
        change,
        new Date().toISOString(),
        id,
      ]),

    listPurchases: (materialId: string) =>
      db.getAll<Purchase>(
        `${PURCHASE} AND material_id = ? ORDER BY purchased_on DESC, created_at DESC`,
        [materialId],
      ),

    getPurchase: (id: string) =>
      db.getFirst<Purchase & { materialId: string }>(
        `SELECT id, quantity, total_minor AS totalMinor, material_id AS materialId
         FROM material_purchases WHERE id = ? AND deleted_at IS NULL`,
        [id],
      ),

    async createPurchase(materialId: string, { addToExpenses, ...purchase }: PurchaseDraft): Promise<string> {
      const id = newId();
      await insertRecord(db, 'material_purchases', { id, materialId, ...purchase });
      return id;
    },

    removePurchase: (id: string) => softDelete(db, 'material_purchases', id),

    listUses: (materialId: string) =>
      db.getAll<MaterialUse>(
        `SELECT c.id AS creationId, c.name AS creationName, SUM(u.quantity) AS quantity,
           c.created_on AS usedOn
         FROM creation_materials u JOIN creations c ON c.id = u.creation_id
         WHERE u.material_id = ? AND c.deleted_at IS NULL
         GROUP BY c.id ORDER BY c.created_on DESC`,
        [materialId],
      ),
  };
}

export type MaterialRepository = ReturnType<typeof createMaterialRepository>;
