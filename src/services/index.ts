import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';

import { openDatabase, openTemporaryDatabase } from '@/database/client';
import { migrate } from '@/database/migrate';
import { migrations } from '@/database/migrations';
import type { Database } from '@/database/types';
import { createCategoryRepository } from '@/repositories/categoryRepository';
import { createClientRepository } from '@/repositories/clientRepository';
import { createCreationRepository } from '@/repositories/creationRepository';
import { createExpenseRepository } from '@/repositories/expenseRepository';
import { createMaterialRepository } from '@/repositories/materialRepository';
import { createMeasurementRepository } from '@/repositories/measurementRepository';
import { createOrderRepository } from '@/repositories/orderRepository';
import { createReportRepository } from '@/repositories/reportRepository';
import { createSettingsRepository } from '@/repositories/settingsRepository';
import { fileStorage } from '@/storage/files';
import { secureStorage } from '@/storage/secureStorage';
import type { FileStorage } from '@/storage/types';
import { newId } from '@/utils/id';

import { createBackupService } from './backupService';
import { createClientService } from './clientService';
import { createCreationService } from './creationService';
import { createDashboardService } from './dashboardService';
import { createExpenseService } from './expenseService';
import { createLockService } from './lockService';
import { createMaterialService } from './materialService';
import { createOrderService } from './orderService';
import { createReportService } from './reportService';
import { createSettingsService } from './settingsService';

type TemporaryDatabase = Database & { close: () => void | Promise<void> };

/** The only place where the storage, repository and business layers are joined. */
export function createServices(
  db: Database,
  files: FileStorage,
  openTemporary: () => Promise<TemporaryDatabase>,
) {
  const expenses = createExpenseRepository(db);
  const orders = createOrderRepository(db);
  const creations = createCreationRepository(db);
  const materials = createMaterialRepository(db);
  return {
    settings: createSettingsService(createSettingsRepository(db)),
    dashboard: createDashboardService(expenses, orders),
    categories: createCategoryRepository(db),
    expenses: createExpenseService(expenses),
    clients: createClientService(createClientRepository(db), orders),
    measurements: createMeasurementRepository(db),
    materials: createMaterialService(db, materials, expenses),
    creations: createCreationService(db, creations, materials, orders),
    orders: createOrderService(db, orders, creations),
    reports: createReportService(createReportRepository(db), expenses, orders),
    backup: createBackupService(db, files, openTemporary),
    /** Writes a text file that can be shared, and returns its address. */
    async exportText(fileName: string, text: string): Promise<string> {
      const file = await files.createExport(fileName);
      await file.write(new TextEncoder().encode(text));
      return file.finish();
    },
    photos: { uri: files.photoUri, save: files.savePhoto, asBase64: files.photoAsBase64 },
  };
}

export type Services = ReturnType<typeof createServices>;

export async function startServices() {
  const db = await openDatabase();
  await migrate(db, migrations);
  await fileStorage.init();
  const services = createServices(db, fileStorage, openTemporaryDatabase);
  const lock = createLockService(
    secureStorage,
    {
      sha256: (text) => digestStringAsync(CryptoDigestAlgorithm.SHA256, text),
      randomSalt: newId,
    },
    await services.settings.installId(),
  );
  return { services, lock };
}
