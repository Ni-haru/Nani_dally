import { insertRecord } from '@/database/records';
import type { Database } from '@/database/types';
import type { Category, CategoryScope } from '@/features/expenses/types';
import { newId } from '@/utils/id';

export function createCategoryRepository(db: Database) {
  return {
    list: (scope: CategoryScope) =>
      db.getAll<Category>(
        `SELECT id, scope, translation_key AS translationKey, name FROM categories
         WHERE scope = ? AND deleted_at IS NULL
         ORDER BY translation_key IS NULL, sort_order, created_at`,
        [scope],
      ),

    async create(scope: CategoryScope, name: string): Promise<string> {
      const id = newId();
      await insertRecord(db, 'categories', { id, scope, name: name.trim() });
      return id;
    },
  };
}
