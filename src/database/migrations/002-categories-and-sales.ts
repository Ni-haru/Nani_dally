import type { Migration } from '../types';

const createdAt = '2026-01-01T00:00:00.000Z';

const builtIn: Record<'personal' | 'business' | 'material', string[]> = {
  personal: ['groceries', 'household', 'transport', 'electricity', 'other'],
  business: ['fabric', 'thread', 'buttons', 'zippers', 'decorations', 'other'],
  material: ['fabric', 'thread', 'buttons', 'zippers', 'lace', 'decorations', 'other'],
};

const rows = Object.entries(builtIn).flatMap(([scope, keys]) =>
  keys.map(
    (key, index) =>
      `('${scope}-${key}', '${scope}', '${key}', NULL, ${index}, '${createdAt}', '${createdAt}')`,
  ),
);

/**
 * Adds the built-in categories, and the day a piece was delivered or sold.
 * Reports need that day: a sale belongs to the month it happened in, not the
 * month the order was taken.
 */
export const categoriesAndSales: Migration = {
  version: 2,
  name: 'categories-and-sales',
  sql: `
INSERT INTO categories (id, scope, translation_key, name, sort_order, created_at, updated_at) VALUES
${rows.join(',\n')};

ALTER TABLE orders ADD COLUMN delivered_on TEXT;
ALTER TABLE creations ADD COLUMN sold_on TEXT;
CREATE INDEX idx_orders_delivered ON orders (delivered_on);
CREATE INDEX idx_payments_paid_on ON payments (paid_on);
`,
};
