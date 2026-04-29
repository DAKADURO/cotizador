-- Migration 001: Add missing indexes for enterprise performance
-- These indexes prevent full table scans on filtered queries
-- Safe to run multiple times (IF NOT EXISTS)

-- customers: filtrado por distributor (cada distributor ve sus clientes)
CREATE INDEX IF NOT EXISTS idx_customers_distributor_id ON customers(distributor_id);

-- quotes: filtrado por distributor + status (dashboard stats, listas)
CREATE INDEX IF NOT EXISTS idx_quotes_distributor_id ON quotes(distributor_id);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_quotes_created_at ON quotes(created_at);

-- purchase_orders: filtrado por distributor + status
CREATE INDEX IF NOT EXISTS idx_purchase_orders_distributor_id ON purchase_orders(distributor_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status);

-- projects: filtrado por distributor + status + duplicate check
CREATE INDEX IF NOT EXISTS idx_projects_distributor_id ON projects(distributor_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_customer_phone_status ON projects(customer_phone, status);

-- sessions: auth middleware valida en CADA request
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_distributor_id ON sessions(distributor_id);

-- notifications: filtrado por usuario
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_is_read ON notifications(user_id, is_read);

-- verification_codes: OTP lookup
CREATE INDEX IF NOT EXISTS idx_verification_codes_distributor_id ON verification_codes(distributor_id);
CREATE INDEX IF NOT EXISTS idx_verification_codes_lookup ON verification_codes(distributor_id, used, expires_at);

-- quote_items: join con quotes
CREATE INDEX IF NOT EXISTS idx_quote_items_quote_id ON quote_items(quote_id);

-- purchase_order_items: join con orders
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_order_id ON purchase_order_items(purchase_order_id);

-- project_updates: timeline de proyecto
CREATE INDEX IF NOT EXISTS idx_project_updates_project_id ON project_updates(project_id);

-- audit_logs: consulta por entidad y por usuario
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);

-- rebate_records: consulta por distributor y periodo
CREATE INDEX IF NOT EXISTS idx_rebate_records_distributor_id ON rebate_records(distributor_id);
CREATE INDEX IF NOT EXISTS idx_rebate_records_period_id ON rebate_records(rebate_period_id);

-- price_history: consulta por producto
CREATE INDEX IF NOT EXISTS idx_price_history_product_id ON price_history(product_id);

-- products: búsqueda por código y categoría
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);

-- backups: limpieza de expirados
CREATE INDEX IF NOT EXISTS idx_backups_expires_at ON backups(expires_at);
