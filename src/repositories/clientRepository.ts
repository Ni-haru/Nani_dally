import { containing, insertRecord, softDelete, updateRecord } from '@/database/records';
import type { Database } from '@/database/types';
import type { Client, ClientDraft } from '@/features/clients/types';
import { newId } from '@/utils/id';

const SELECT = `
SELECT id, full_name AS fullName, phone, photo_path AS photoPath, notes, created_at AS createdAt
FROM clients WHERE deleted_at IS NULL`;

export function createClientRepository(db: Database) {
  return {
    list(search = ''): Promise<Client[]> {
      const digits = search.replace(/\D/g, '');
      if (!search.trim()) return db.getAll(`${SELECT} ORDER BY full_name COLLATE NOCASE`);
      // Phone numbers match however they were spaced: 06 12 34 or 061234.
      return db.getAll(
        `${SELECT} AND (full_name LIKE ? ESCAPE '\\'
           OR (? <> '' AND REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '.', '') LIKE ?))
         ORDER BY full_name COLLATE NOCASE`,
        [containing(search), digits, `%${digits}%`],
      );
    },

    get: (id: string) => db.getFirst<Client>(`${SELECT} AND id = ?`, [id]),

    async create(draft: ClientDraft): Promise<string> {
      const id = newId();
      await insertRecord(db, 'clients', { id, ...draft });
      return id;
    },

    update: (id: string, draft: ClientDraft) => updateRecord(db, 'clients', id, { ...draft }),

    remove: (id: string) => softDelete(db, 'clients', id),
  };
}
