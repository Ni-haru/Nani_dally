import type { Migration } from '../types';
import { initialSchema } from './001-initial-schema';

/**
 * In order, versions 1, 2, 3… Never edit a migration once a phone has run it:
 * add a new one instead, so existing data is carried forward.
 */
export const migrations: readonly Migration[] = [initialSchema];
