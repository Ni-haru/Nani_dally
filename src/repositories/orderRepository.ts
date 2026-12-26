import { containing, insertRecord, softDelete, updateRecord } from '@/database/records';
import type { Database, SqlValue } from '@/database/types';
import type {
  Order,
  OrderDraft,
  OrderStatus,
  OrderSummary,
  Payment,
  PaymentDraft,
} from '@/features/orders/types';
import type { DayKey } from '@/utils/date';
import { newId } from '@/utils/id';

const PAID = `(SELECT COALESCE(SUM(amount_minor), 0) FROM payments p
  WHERE p.order_id = o.id AND p.deleted_at IS NULL)`;

const COLUMNS = `
o.id, o.reference, o.client_id AS clientId, c.full_name AS clientName,
i.creation_id AS creationId, k.name AS creationName, i.description,
o.agreed_price_minor AS agreedPriceMinor, ${PAID} AS paidMinor, o.ordered_on AS orderedOn,
o.due_on AS dueOn, o.status`;

const FROM = `
FROM orders o
JOIN clients c ON c.id = o.client_id
LEFT JOIN order_items i ON i.order_id = o.id
LEFT JOIN creations k ON k.id = i.creation_id
WHERE o.deleted_at IS NULL`;

/** The parts have their own tables. */
const toRow = ({ creationId, description, photos, ...row }: OrderDraft) => row;

export interface OrderFilter {
  statuses?: readonly OrderStatus[];
  search?: string;
  clientId?: string;
}

export function createOrderRepository(db: Database) {
  const saveParts = async (orderId: string, draft: OrderDraft) => {
    await insertRecord(db, 'order_items', {
      id: newId(),
      orderId,
      creationId: draft.creationId,
      description: draft.description,
    });
    for (const [index, path] of draft.photos.entries()) {
      await db.run(
        `INSERT INTO order_photos (id, order_id, path, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [newId(), orderId, path, index, new Date().toISOString()],
      );
    }
  };

  const count = async (sql: string, params: SqlValue[]): Promise<number> =>
    (await db.getFirst<{ total: number }>(sql, params))?.total ?? 0;

  return {
    countByStatus: (statuses: readonly OrderStatus[]) =>
      count(
        `SELECT COUNT(*) AS total FROM orders
         WHERE deleted_at IS NULL AND status IN (${statuses.map(() => '?').join(', ')})`,
        [...statuses],
      ),

    /** Unfinished orders first, by delivery date; then the finished ones, newest first. */
    list({ statuses, search = '', clientId }: OrderFilter = {}): Promise<OrderSummary[]> {
      const where: string[] = [];
      const params: SqlValue[] = [];
      if (statuses) {
        where.push(`o.status IN (${statuses.map(() => '?').join(', ')})`);
        params.push(...statuses);
      }
      if (clientId) {
        where.push('o.client_id = ?');
        params.push(clientId);
      }
      if (search.trim()) {
        where.push(`(c.full_name LIKE ? ESCAPE '\\' OR k.name LIKE ? ESCAPE '\\'
          OR i.description LIKE ? ESCAPE '\\' OR o.reference = ?)`);
        const text = containing(search);
        params.push(text, text, text, search.trim());
      }
      return db.getAll(
        `SELECT ${COLUMNS} ${FROM} ${where.map((condition) => `AND ${condition}`).join(' ')}
         ORDER BY o.status IN ('delivered', 'cancelled'),
           CASE WHEN o.status IN ('delivered', 'cancelled') THEN NULL ELSE COALESCE(o.due_on, '9999') END,
           o.ordered_on DESC, o.created_at DESC`,
        params,
      );
    },

    async get(id: string): Promise<Order | null> {
      const row = await db.getFirst<Omit<Order, 'photos' | 'payments'>>(
        `SELECT ${COLUMNS}, o.notes, o.delivered_on AS deliveredOn,
           o.measurement_session_id AS measurementSessionId ${FROM} AND o.id = ?`,
        [id],
      );
      if (!row) return null;
      const [photos, payments] = await Promise.all([
        db.getAll<{ path: string }>(
          'SELECT path FROM order_photos WHERE order_id = ? ORDER BY sort_order',
          [id],
        ),
        db.getAll<Payment>(
          `SELECT id, kind, amount_minor AS amountMinor, paid_on AS paidOn, notes FROM payments
           WHERE order_id = ? AND deleted_at IS NULL ORDER BY paid_on, created_at`,
          [id],
        ),
      ]);
      return { ...row, photos: photos.map(({ path }) => path), payments };
    },

    async insert(draft: OrderDraft): Promise<string> {
      const id = newId();
      const next = await count(
        'SELECT COALESCE(MAX(CAST(reference AS INTEGER)), 0) + 1 AS total FROM orders',
        [],
      );
      await insertRecord(db, 'orders', { id, reference: String(next), ...toRow(draft) });
      await saveParts(id, draft);
      return id;
    },

    async update(id: string, draft: OrderDraft): Promise<void> {
      await updateRecord(db, 'orders', id, toRow(draft));
      await db.run('DELETE FROM order_items WHERE order_id = ?', [id]);
      await db.run('DELETE FROM order_photos WHERE order_id = ?', [id]);
      await saveParts(id, draft);
    },

    setStatus: (id: string, status: OrderStatus, deliveredOn: DayKey | null) =>
      updateRecord(db, 'orders', id, { status, deliveredOn }),

    remove: (id: string) => softDelete(db, 'orders', id),

    async addPayment(
      orderId: string,
      kind: Payment['kind'],
      payment: PaymentDraft,
    ): Promise<void> {
      await insertRecord(db, 'payments', {
        id: newId(),
        orderId,
        kind,
        ...payment,
      });
    },

    removePayment: (id: string) => softDelete(db, 'payments', id),

    /** Orders that still need work or money, so the client must be kept. */
    countOpenForClient: (clientId: string) =>
      count(
        `SELECT COUNT(*) AS total FROM orders o
         WHERE o.client_id = ? AND o.deleted_at IS NULL AND o.status <> 'cancelled'
           AND (o.status <> 'delivered' OR ${PAID} < o.agreed_price_minor)`,
        [clientId],
      ),

    countActiveForCreation: (creationId: string) =>
      count(
        `SELECT COUNT(*) AS total FROM orders o JOIN order_items i ON i.order_id = o.id
         WHERE i.creation_id = ? AND o.deleted_at IS NULL
           AND o.status NOT IN ('delivered', 'cancelled')`,
        [creationId],
      ),
  };
}

export type OrderRepository = ReturnType<typeof createOrderRepository>;
