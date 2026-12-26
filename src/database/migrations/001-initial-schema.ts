import type { Migration } from '../types';

/**
 * Conventions used by every table:
 * - ids are text, so records created on two phones can be merged one day
 * - `*_minor` columns are money in centimes, always whole numbers
 * - `*_on` columns are local days (YYYY-MM-DD), `*_at` columns are UTC timestamps
 * - `deleted_at` hides a record without breaking the history that points to it
 */
export const initialSchema: Migration = {
  version: 1,
  name: 'initial-schema',
  sql: `
CREATE TABLE settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('personal', 'business', 'material')),
  -- Built-in categories are translated from their key, custom ones use the name.
  translation_key TEXT,
  name TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  CHECK (translation_key IS NOT NULL OR name IS NOT NULL)
);

CREATE TABLE clients (
  id TEXT PRIMARY KEY NOT NULL,
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) > 0),
  phone TEXT,
  photo_path TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX idx_clients_full_name ON clients (full_name);
CREATE INDEX idx_clients_phone ON clients (phone);

CREATE TABLE custom_measurement_types (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'cm',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

-- One row each time a client is measured. New measurements add a session.
CREATE TABLE measurement_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE RESTRICT,
  measured_on TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX idx_measurement_sessions_client ON measurement_sessions (client_id, measured_on);

CREATE TABLE measurements (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL REFERENCES measurement_sessions (id) ON DELETE CASCADE,
  standard_type TEXT CHECK (
    standard_type IN ('shoulder', 'bust', 'waist', 'hips', 'height', 'arm_length', 'garment_length')
  ),
  custom_type_id TEXT REFERENCES custom_measurement_types (id) ON DELETE RESTRICT,
  value REAL NOT NULL CHECK (value > 0),
  unit TEXT NOT NULL DEFAULT 'cm',
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK ((standard_type IS NULL) <> (custom_type_id IS NULL)),
  UNIQUE (session_id, standard_type),
  UNIQUE (session_id, custom_type_id)
);

CREATE TABLE materials (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  category_id TEXT REFERENCES categories (id) ON DELETE RESTRICT,
  photo_path TEXT,
  unit TEXT NOT NULL,
  quantity REAL NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE material_purchases (
  id TEXT PRIMARY KEY NOT NULL,
  material_id TEXT NOT NULL REFERENCES materials (id) ON DELETE RESTRICT,
  quantity REAL NOT NULL CHECK (quantity > 0),
  total_minor INTEGER NOT NULL CHECK (typeof(total_minor) = 'integer' AND total_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'MAD',
  supplier TEXT,
  purchased_on TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX idx_material_purchases_material ON material_purchases (material_id, purchased_on);

CREATE TABLE expenses (
  id TEXT PRIMARY KEY NOT NULL,
  description TEXT NOT NULL,
  amount_minor INTEGER NOT NULL CHECK (typeof(amount_minor) = 'integer' AND amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'MAD',
  spent_on TEXT NOT NULL,
  spent_time TEXT NOT NULL,
  expense_type TEXT NOT NULL CHECK (expense_type IN ('personal', 'business')),
  category_id TEXT REFERENCES categories (id) ON DELETE RESTRICT,
  -- The one cash expense of a material purchase. Using the material later adds
  -- to a creation's cost but never creates a second expense.
  material_purchase_id TEXT UNIQUE REFERENCES material_purchases (id) ON DELETE RESTRICT,
  receipt_path TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX idx_expenses_spent_on ON expenses (spent_on);
CREATE INDEX idx_expenses_category ON expenses (category_id);

CREATE TABLE creations (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_on TEXT NOT NULL,
  labor_minor INTEGER NOT NULL DEFAULT 0 CHECK (typeof(labor_minor) = 'integer' AND labor_minor >= 0),
  selling_price_minor INTEGER CHECK (selling_price_minor IS NULL OR (typeof(selling_price_minor) = 'integer' AND selling_price_minor >= 0)),
  discount_minor INTEGER NOT NULL DEFAULT 0 CHECK (typeof(discount_minor) = 'integer' AND discount_minor >= 0),
  delivery_minor INTEGER NOT NULL DEFAULT 0 CHECK (typeof(delivery_minor) = 'integer' AND delivery_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'MAD',
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'available', 'sold')),
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX idx_creations_status ON creations (status);

CREATE TABLE creation_photos (
  id TEXT PRIMARY KEY NOT NULL,
  creation_id TEXT NOT NULL REFERENCES creations (id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_creation_photos_creation ON creation_photos (creation_id, sort_order);

-- Name and cost are copied, so later price changes do not rewrite old creations.
CREATE TABLE creation_materials (
  id TEXT PRIMARY KEY NOT NULL,
  creation_id TEXT NOT NULL REFERENCES creations (id) ON DELETE CASCADE,
  material_id TEXT REFERENCES materials (id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  quantity REAL NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  cost_minor INTEGER NOT NULL CHECK (typeof(cost_minor) = 'integer' AND cost_minor >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_creation_materials_creation ON creation_materials (creation_id);
CREATE INDEX idx_creation_materials_material ON creation_materials (material_id);

CREATE TABLE creation_expenses (
  id TEXT PRIMARY KEY NOT NULL,
  creation_id TEXT NOT NULL REFERENCES creations (id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  cost_minor INTEGER NOT NULL CHECK (typeof(cost_minor) = 'integer' AND cost_minor >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_creation_expenses_creation ON creation_expenses (creation_id);

CREATE TABLE orders (
  id TEXT PRIMARY KEY NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE RESTRICT,
  measurement_session_id TEXT REFERENCES measurement_sessions (id) ON DELETE RESTRICT,
  agreed_price_minor INTEGER NOT NULL CHECK (typeof(agreed_price_minor) = 'integer' AND agreed_price_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'MAD',
  ordered_on TEXT NOT NULL,
  due_on TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'in_progress', 'ready', 'delivered', 'cancelled')
  ),
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX idx_orders_client ON orders (client_id);
CREATE INDEX idx_orders_status ON orders (status, due_on);

CREATE TABLE order_items (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  creation_id TEXT REFERENCES creations (id) ON DELETE RESTRICT,
  description TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (creation_id IS NOT NULL OR description IS NOT NULL)
);
CREATE INDEX idx_order_items_order ON order_items (order_id);
CREATE INDEX idx_order_items_creation ON order_items (creation_id);

CREATE TABLE order_photos (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_order_photos_order ON order_photos (order_id, sort_order);

CREATE TABLE payments (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES orders (id) ON DELETE RESTRICT,
  kind TEXT NOT NULL CHECK (kind IN ('deposit', 'payment')),
  amount_minor INTEGER NOT NULL CHECK (typeof(amount_minor) = 'integer' AND amount_minor > 0),
  currency TEXT NOT NULL DEFAULT 'MAD',
  paid_on TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX idx_payments_order ON payments (order_id, paid_on);
`,
};
