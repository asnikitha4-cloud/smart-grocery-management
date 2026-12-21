PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS products (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL COLLATE NOCASE UNIQUE,
	category TEXT NOT NULL,
	price REAL NOT NULL CHECK (price >= 0),
	unit TEXT NOT NULL,
	image TEXT NOT NULL DEFAULT '',
	stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
	low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
	created_at TEXT NOT NULL,
	updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
	id TEXT PRIMARY KEY,
	idempotency_key TEXT UNIQUE,
	customer_email TEXT NOT NULL,
	customer_name TEXT NOT NULL,
	phone TEXT NOT NULL DEFAULT '',
	delivery_address TEXT NOT NULL,
	delivery_instructions TEXT NOT NULL DEFAULT '',
	delivery_date TEXT NOT NULL DEFAULT '',
	subtotal REAL NOT NULL CHECK (subtotal >= 0),
	delivery_charge REAL NOT NULL CHECK (delivery_charge >= 0),
	total_amount REAL NOT NULL CHECK (total_amount >= 0),
	payment_method TEXT NOT NULL,
	payment_status TEXT NOT NULL,
	status TEXT NOT NULL,
	created_at TEXT NOT NULL,
	updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
	order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
	product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
	product_name TEXT NOT NULL,
	unit_price REAL NOT NULL CHECK (unit_price >= 0),
	quantity INTEGER NOT NULL CHECK (quantity > 0),
	PRIMARY KEY (order_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);

CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL COLLATE NOCASE UNIQUE,
        phone TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
);

