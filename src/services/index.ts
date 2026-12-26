import { openDatabase } from '@/database/client';
import { migrate } from '@/database/migrate';
import { migrations } from '@/database/migrations';
import type { Database } from '@/database/types';
import { createExpenseRepository } from '@/repositories/expenseRepository';
import { createOrderRepository } from '@/repositories/orderRepository';
import { createSettingsRepository } from '@/repositories/settingsRepository';

import { createDashboardService } from './dashboardService';
import { createSettingsService } from './settingsService';

/** The only place where the storage, repository and business layers are joined. */
export function createServices(db: Database) {
  return {
    settings: createSettingsService(createSettingsRepository(db)),
    dashboard: createDashboardService(createExpenseRepository(db), createOrderRepository(db)),
  };
}

export type Services = ReturnType<typeof createServices>;

export async function startServices(): Promise<Services> {
  const db = await openDatabase();
  await migrate(db, migrations);
  return createServices(db);
}
