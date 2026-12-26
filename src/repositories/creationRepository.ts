import { containing, insertRecord, softDelete, updateRecord } from '@/database/records';
import type { Database, SqlValue } from '@/database/types';
import type {
  Creation,
  CreationDraft,
  CreationStatus,
  CreationSummary,
  ExtraCost,
  UsedMaterial,
} from '@/features/creations/types';
import { newId } from '@/utils/id';

/** The parts have their own tables. */
const toRow = ({ materials, extras, photos, ...row }: CreationDraft) => row;

export interface StockUse {
  materialId: string;
  quantity: number;
}

export function createCreationRepository(db: Database) {
  const saveParts = async (creationId: string, draft: CreationDraft) => {
    for (const item of draft.materials) {
      await insertRecord(db, 'creation_materials', {
        id: newId(),
        creationId,
        ...item,
      });
    }
    for (const extra of draft.extras) {
      await insertRecord(db, 'creation_expenses', {
        id: newId(),
        creationId,
        ...extra,
      });
    }
    for (const [index, path] of draft.photos.entries()) {
      await db.run(
        `INSERT INTO creation_photos (id, creation_id, path, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [newId(), creationId, path, index, new Date().toISOString()],
      );
    }
  };

  return {
    list({ search = '', status }: { search?: string; status?: CreationStatus } = {}) {
      const where = ['c.deleted_at IS NULL'];
      const params: SqlValue[] = [];
      if (status) {
        where.push('c.status = ?');
        params.push(status);
      }
      if (search.trim()) {
        where.push("(c.name LIKE ? ESCAPE '\\' OR c.description LIKE ? ESCAPE '\\')");
        params.push(containing(search), containing(search));
      }
      return db.getAll<CreationSummary>(
        `SELECT c.id, c.name, c.description, c.status,
           MAX(0, c.selling_price_minor - c.discount_minor) AS priceMinor,
           (SELECT path FROM creation_photos p WHERE p.creation_id = c.id
            ORDER BY sort_order LIMIT 1) AS photo
         FROM creations c WHERE ${where.join(' AND ')}
         ORDER BY c.created_on DESC, c.created_at DESC`,
        params,
      );
    },

    async get(id: string): Promise<Creation | null> {
      const row = await db.getFirst<Omit<Creation, 'materials' | 'extras' | 'photos'>>(
        `SELECT id, name, description, created_on AS createdOn, labor_minor AS laborMinor,
           selling_price_minor AS sellingPriceMinor, discount_minor AS discountMinor,
           delivery_minor AS deliveryMinor, status, sold_on AS soldOn, notes
         FROM creations WHERE id = ? AND deleted_at IS NULL`,
        [id],
      );
      if (!row) return null;
      const [materials, extras, photos] = await Promise.all([
        db.getAll<UsedMaterial>(
          `SELECT material_id AS materialId, name, quantity, unit, cost_minor AS costMinor
           FROM creation_materials WHERE creation_id = ? ORDER BY rowid`,
          [id],
        ),
        db.getAll<ExtraCost>(
          `SELECT label, cost_minor AS costMinor FROM creation_expenses
           WHERE creation_id = ? ORDER BY rowid`,
          [id],
        ),
        db.getAll<{ path: string }>(
          'SELECT path FROM creation_photos WHERE creation_id = ? ORDER BY sort_order',
          [id],
        ),
      ]);
      return { ...row, materials, extras, photos: photos.map(({ path }) => path) };
    },

    /** How much of each stocked material the creation currently uses. */
    stockUses: (id: string) =>
      db.getAll<StockUse>(
        `SELECT material_id AS materialId, quantity FROM creation_materials
         WHERE creation_id = ? AND material_id IS NOT NULL`,
        [id],
      ),

    async insert(id: string, draft: CreationDraft): Promise<void> {
      await insertRecord(db, 'creations', { id, ...toRow(draft) });
      await saveParts(id, draft);
    },

    async update(id: string, draft: CreationDraft): Promise<void> {
      await updateRecord(db, 'creations', id, toRow(draft));
      for (const table of ['creation_materials', 'creation_expenses', 'creation_photos']) {
        await db.run(`DELETE FROM ${table} WHERE creation_id = ?`, [id]);
      }
      await saveParts(id, draft);
    },

    setStatus: (id: string, status: CreationStatus, soldOn: string | null) =>
      updateRecord(db, 'creations', id, { status, soldOn }),

    remove: (id: string) => softDelete(db, 'creations', id),
  };
}

export type CreationRepository = ReturnType<typeof createCreationRepository>;
