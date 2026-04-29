import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  boolean,
  timestamp,
  decimal,
  integer,
  uuid,
  date,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================
// CONSTANTES Y TIPOS
// ============================================

export const userRoles = [
  "superadmin",
  "admin",
  "distribuidor",
  "asociado",
] as const;
export type UserRole = (typeof userRoles)[number];

export const userStatuses = [
  "pending",
  "active",
  "inactive",
  "rejected",
] as const;
export type UserStatus = (typeof userStatuses)[number];

// NUEVO: Niveles de distribuidor para descuentos escalonados
export const distributorLevels = [
  "bronce",
  "plata",
  "oro",
  "platino",
  "partner",
] as const;
export type DistributorLevel = (typeof distributorLevels)[number];

// ============================================
// TABLA: DISTRIBUTORS (con campos nuevos de auth)
// ============================================

export const distributors = pgTable("distributors", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  email: varchar("email", { length: 255 }).notNull().unique(),
  phone: varchar("phone", { length: 50 }),
  companyName: varchar("company_name", { length: 255 }).notNull(),
  contactName: varchar("contact_name", { length: 255 }),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  country: varchar("country", { length: 100 }).default("México"),
  role: varchar("role", { length: 20 }).default("asociado").notNull(),
  vipDiscountPercent: decimal("vip_discount_percent", {
    precision: 5,
    scale: 2,
  }),
  status: varchar("status", { length: 20 }).default("pending").notNull(),
  approvedBy: uuid("approved_by"),
  approvedAt: timestamp("approved_at"),
  logoUrl: text("logo_url"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),

  // ========== CAMPOS NUEVOS PARA AUTENTICACIÓN ==========

  // Autenticación con contraseña
  passwordHash: varchar("password_hash", { length: 255 }),
  passwordChangedAt: timestamp("password_changed_at"),
  passwordResetToken: varchar("password_reset_token", { length: 255 }),
  passwordResetExpires: timestamp("password_reset_expires"),

  // Verificación de email
  emailVerified: boolean("email_verified").default(false),

  // 2FA - Autenticación de dos factores
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  twoFactorSecret: varchar("two_factor_secret", { length: 255 }),
  twoFactorBackupCodes: text("two_factor_backup_codes"), // JSON array

  // Control de sesiones y seguridad
  lastLoginAt: timestamp("last_login_at"),
  failedLoginAttempts: integer("failed_login_attempts").default(0),
  lockedUntil: timestamp("locked_until"),

  // Nivel de distribuidor (para descuentos escalonados)
  distributorLevel: varchar("distributor_level", { length: 20 }).default(
    "bronce",
  ),

  // Onboarding
  onboardingCompleted: boolean("onboarding_completed").default(false),
});

// ============================================
// NUEVA TABLA: ACCESS REQUESTS (Solicitudes de acceso)
// ============================================

export const accessRequests = pgTable("access_requests", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),

  // Información del solicitante
  email: varchar("email", { length: 255 }).notNull(),
  companyName: varchar("company_name", { length: 255 }).notNull(),
  contactName: varchar("contact_name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }),

  // Información adicional
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  country: varchar("country", { length: 100 }).default("México"),
  rfc: varchar("rfc", { length: 20 }),
  website: varchar("website", { length: 255 }),

  // Motivo de solicitud
  businessDescription: text("business_description"),
  referredBy: varchar("referred_by", { length: 255 }),

  // Estado de la solicitud
  status: varchar("status", { length: 20 }).default("pending").notNull(), // pending, approved, rejected

  // Procesamiento por admin
  reviewedBy: uuid("reviewed_by").references(() => distributors.id),
  reviewedAt: timestamp("reviewed_at"),
  rejectionReason: text("rejection_reason"),

  // Rol y nivel asignados (si se aprueba)
  assignedRole: varchar("assigned_role", { length: 20 }),
  assignedLevel: varchar("assigned_level", { length: 20 }),

  // Token para completar registro
  registrationToken: varchar("registration_token", { length: 255 }),
  registrationTokenExpires: timestamp("registration_token_expires"),

  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ============================================
// TABLAS EXISTENTES (SIN CAMBIOS)
// ============================================

export const verificationCodes = pgTable("verification_codes", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  distributorId: uuid("distributor_id").references(() => distributors.id),
  code: varchar("code", { length: 6 }).notNull(),
  type: varchar("type", { length: 20 }).notNull(),
  channel: varchar("channel", { length: 20 }).notNull(),
  destination: varchar("destination", { length: 255 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false),
  attempts: integer("attempts").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const customers = pgTable("customers", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  distributorId: uuid("distributor_id").references(() => distributors.id),
  companyName: varchar("company_name", { length: 255 }).notNull(),
  contactName: varchar("contact_name", { length: 255 }),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  rfc: varchar("rfc", { length: 20 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const productCategories = pgTable("product_categories", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull().unique(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description"),
  icon: varchar("icon", { length: 50 }),
  customFields: jsonb("custom_fields").default([]),
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: uuid("created_by").references(() => distributors.id),
  updatedBy: uuid("updated_by").references(() => distributors.id),
});

export const products = pgTable("products", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  itemCode: varchar("item_code", { length: 20 }).notNull().unique(),
  description: varchar("description", { length: 500 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  nominalDiameterInches: varchar("nominal_diameter_inches", { length: 20 }),
  nominalDiameterMm: integer("nominal_diameter_mm"),
  listPriceUsd: decimal("list_price_usd", {
    precision: 10,
    scale: 2,
  }).notNull(),
  isActive: boolean("is_active").default(true),
  categoryId: uuid("category_id").references(() => productCategories.id),
  customData: jsonb("custom_data").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: uuid("updated_by").references(() => distributors.id),
});

export const categoryVisibility = pgTable("category_visibility", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: uuid("category_id").notNull().references(() => productCategories.id),
  userId: uuid("user_id").notNull().references(() => distributors.id),
  isVisible: boolean("is_visible").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const productAuditLog = pgTable("product_audit_log", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: uuid("entity_id").notNull(),
  action: varchar("action", { length: 20 }).notNull(),
  changes: jsonb("changes"),
  userId: uuid("user_id").references(() => distributors.id),
  userEmail: varchar("user_email", { length: 255 }),
  ipAddress: varchar("ip_address", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const bulkImportLogs = pgTable("bulk_import_logs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: uuid("category_id").references(() => productCategories.id),
  fileName: varchar("file_name", { length: 255 }),
  totalRows: integer("total_rows").default(0),
  createdCount: integer("created_count").default(0),
  updatedCount: integer("updated_count").default(0),
  deactivatedCount: integer("deactivated_count").default(0),
  errorCount: integer("error_count").default(0),
  errors: jsonb("errors").default([]),
  status: varchar("status", { length: 20 }).default("pending"),
  action: varchar("action", { length: 20 }).default("import"),
  userId: uuid("user_id").references(() => distributors.id),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const projectStatuses = [
  "active",
  "quoted",
  "won",
  "lost",
  "expired",
] as const;
export type ProjectStatus = (typeof projectStatuses)[number];

export const projects = pgTable("projects", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  projectNumber: varchar("project_number", { length: 20 }).notNull().unique(),
  distributorId: uuid("distributor_id").references(() => distributors.id),
  customerName: varchar("customer_name", { length: 255 }).notNull(),
  customerContact: varchar("customer_contact", { length: 255 }),
  customerEmail: varchar("customer_email", { length: 255 }),
  customerPhone: varchar("customer_phone", { length: 50 }).notNull(),
  customerAddress: text("customer_address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  projectDescription: text("project_description").notNull(),
  estimatedValueUsd: decimal("estimated_value_usd", {
    precision: 12,
    scale: 2,
  }),
  status: varchar("status", { length: 20 }).default("active"),
  protectionExpiresAt: date("protection_expires_at").notNull(),
  lastUpdateAt: timestamp("last_update_at").defaultNow(),
  nextUpdateRequiredAt: date("next_update_required_at"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const projectUpdates = pgTable("project_updates", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  projectId: uuid("project_id").references(() => projects.id, {
    onDelete: "cascade",
  }),
  updateType: varchar("update_type", { length: 20 }).notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const quotes = pgTable("quotes", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  quoteNumber: varchar("quote_number", { length: 20 }).notNull().unique(),
  distributorId: uuid("distributor_id").references(() => distributors.id),
  customerId: uuid("customer_id").references(() => customers.id),
  projectId: uuid("project_id").references(() => projects.id),
  customerName: varchar("customer_name", { length: 255 }),
  customerEmail: varchar("customer_email", { length: 255 }),
  customerPhone: varchar("customer_phone", { length: 50 }),
  baseDiscountPercent: decimal("base_discount_percent", {
    precision: 5,
    scale: 2,
  }).default("30"),
  projectBonusPercent: decimal("project_bonus_percent", {
    precision: 5,
    scale: 2,
  }).default("0"),
  prepayBonusPercent: decimal("prepay_bonus_percent", {
    precision: 5,
    scale: 2,
  }).default("0"),
  totalDiscountPercent: decimal("total_discount_percent", {
    precision: 5,
    scale: 2,
  }),
  subtotalUsd: decimal("subtotal_usd", { precision: 12, scale: 2 }),
  installationLaborUsd: decimal("installation_labor_usd", {
    precision: 12,
    scale: 2,
  }).default("0"),
  installationMaterialsUsd: decimal("installation_materials_usd", {
    precision: 12,
    scale: 2,
  }).default("0"),
  discountPercent: decimal("discount_percent", {
    precision: 5,
    scale: 2,
  }).default("0"),
  discountAmountUsd: decimal("discount_amount_usd", {
    precision: 12,
    scale: 2,
  }).default("0"),
  marginPercent: decimal("margin_percent", { precision: 5, scale: 2 }),
  includeIva: boolean("include_iva").default(true),
  ivaRate: decimal("iva_rate", { precision: 5, scale: 2 }).default("16"),
  ivaAmountUsd: decimal("iva_amount_usd", { precision: 12, scale: 2 }).default(
    "0",
  ),
  totalUsd: decimal("total_usd", { precision: 12, scale: 2 }),
  notes: text("notes"),
  validUntil: timestamp("valid_until"),
  status: varchar("status", { length: 20 }).default("draft"),
  reminderSent: boolean("reminder_sent").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const quoteItems = pgTable("quote_items", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  quoteId: uuid("quote_id").references(() => quotes.id, {
    onDelete: "cascade",
  }),
  productId: uuid("product_id").references(() => products.id),
  itemCode: varchar("item_code", { length: 20 }),
  description: varchar("description", { length: 500 }),
  quantity: integer("quantity").notNull(),
  listPriceUsd: decimal("list_price_usd", { precision: 10, scale: 2 }),
  discountPercent: decimal("discount_percent", { precision: 5, scale: 2 }),
  costPriceUsd: decimal("cost_price_usd", { precision: 10, scale: 2 }),
  salePriceUsd: decimal("sale_price_usd", { precision: 10, scale: 2 }),
  marginPercent: decimal("margin_percent", { precision: 5, scale: 2 }),
  lineTotalUsd: decimal("line_total_usd", { precision: 12, scale: 2 }),
});

export const paymentTypes = ["credit", "prepaid"] as const;
export type PaymentType = (typeof paymentTypes)[number];

export const purchaseOrders = pgTable("purchase_orders", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  orderNumber: varchar("order_number", { length: 20 }).notNull().unique(),
  distributorId: uuid("distributor_id").references(() => distributors.id),
  projectId: uuid("project_id").references(() => projects.id),
  paymentType: varchar("payment_type", { length: 20 }).default("credit"),
  discountPercent: decimal("discount_percent", { precision: 5, scale: 2 }),
  subtotalUsd: decimal("subtotal_usd", { precision: 12, scale: 2 }),
  totalUsd: decimal("total_usd", { precision: 12, scale: 2 }),
  notes: text("notes"),
  status: varchar("status", { length: 20 }).default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  purchaseOrderId: uuid("purchase_order_id").references(
    () => purchaseOrders.id,
    { onDelete: "cascade" },
  ),
  productId: uuid("product_id").references(() => products.id),
  itemCode: varchar("item_code", { length: 20 }),
  description: varchar("description", { length: 500 }),
  quantity: integer("quantity").notNull(),
  listPriceUsd: decimal("list_price_usd", { precision: 10, scale: 2 }),
  discountPercent: decimal("discount_percent", { precision: 5, scale: 2 }),
  costPriceUsd: decimal("cost_price_usd", { precision: 10, scale: 2 }),
  lineTotalUsd: decimal("line_total_usd", { precision: 12, scale: 2 }),
});

export const sessions = pgTable("sessions", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  distributorId: uuid("distributor_id").references(() => distributors.id),
  token: varchar("token", { length: 255 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),

  // NUEVO: Campos adicionales para mejor control de sesiones
  rememberMe: boolean("remember_me").default(false),
  userAgent: text("user_agent"),
  ipAddress: varchar("ip_address", { length: 45 }),
  lastActivityAt: timestamp("last_activity_at").defaultNow(),
});

export const rebatePeriods = pgTable("rebate_periods", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  quarter: integer("quarter").notNull(),
  year: integer("year").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  status: varchar("status", { length: 20 }).default("open"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const rebateRecords = pgTable("rebate_records", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  rebatePeriodId: uuid("rebate_period_id").references(() => rebatePeriods.id),
  distributorId: uuid("distributor_id").references(() => distributors.id),
  month1Purchases: decimal("month1_purchases", {
    precision: 12,
    scale: 2,
  }).default("0"),
  month2Purchases: decimal("month2_purchases", {
    precision: 12,
    scale: 2,
  }).default("0"),
  month3Purchases: decimal("month3_purchases", {
    precision: 12,
    scale: 2,
  }).default("0"),
  totalPurchases: decimal("total_purchases", {
    precision: 12,
    scale: 2,
  }).default("0"),
  monthlyMinimum: decimal("monthly_minimum", {
    precision: 12,
    scale: 2,
  }).default("10000"),
  qualifies: boolean("qualifies").default(false),
  rebatePercent: decimal("rebate_percent", { precision: 5, scale: 2 }).default(
    "10",
  ),
  rebateAmount: decimal("rebate_amount", { precision: 12, scale: 2 }).default(
    "0",
  ),
  paymentStatus: varchar("payment_status", { length: 20 }).default("pending"),
  paymentMethod: varchar("payment_method", { length: 50 }),
  paidAt: timestamp("paid_at"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => distributors.id),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }),
  entityId: uuid("entity_id"),
  oldValues: text("old_values"),
  newValues: text("new_values"),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => distributors.id),
  type: varchar("type", { length: 50 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  link: varchar("link", { length: 500 }),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const priceHistory = pgTable("price_history", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  productId: uuid("product_id").references(() => products.id),
  oldPrice: decimal("old_price", { precision: 10, scale: 2 }),
  newPrice: decimal("new_price", { precision: 10, scale: 2 }),
  changedBy: uuid("changed_by").references(() => distributors.id),
  changeReason: text("change_reason"),
  importBatchId: uuid("import_batch_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const importBatches = pgTable("import_batches", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  uploadedBy: uuid("uploaded_by").references(() => distributors.id),
  filename: varchar("filename", { length: 255 }),
  importType: varchar("import_type", { length: 50 }).default("prices_update"),
  totalRows: integer("total_rows"),
  newProducts: integer("new_products").default(0),
  updatedProducts: integer("updated_products").default(0),
  failedRows: integer("failed_rows"),
  errorLog: text("error_log"),
  status: varchar("status", { length: 20 }).default("processing"),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const backups = pgTable("backups", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  filename: varchar("filename", { length: 255 }).notNull(),
  fileSize: integer("file_size").default(0),
  tablesIncluded: text("tables_included").array(),
  recordCounts: text("record_counts"),
  status: varchar("status", { length: 20 }).default("completed"),
  createdBy: uuid("created_by").references(() => distributors.id),
  downloadUrl: text("download_url"),
  expiresAt: timestamp("expires_at").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================
// TABLA: CHAT CONVERSATIONS (Fase 2)
// ============================================

export const chatConversations = pgTable("chat_conversations", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => distributors.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).default("Nueva conversación"),
  isActive: boolean("is_active").default(true),
  metadata: text("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  conversationId: uuid("conversation_id").references(() => chatConversations.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 20 }).notNull(),
  content: text("content").notNull(),
  toolCalls: text("tool_calls"),
  toolResults: text("tool_results"),
  tokensUsed: integer("tokens_used"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================
// FASE 4: ANALYTICS
// ============================================

export const analyticsEventTypes = [
  "chat",
  "sizing",
  "prequote",
  "rag_search",
  "share",
  "login",
  "page_view",
] as const;
export type AnalyticsEventType = (typeof analyticsEventTypes)[number];

export const analyticsEvents = pgTable("analytics_events", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  type: varchar("type", { length: 50 }).notNull(),
  userId: uuid("user_id").references(() => distributors.id, { onDelete: "set null" }),
  sessionId: varchar("session_id", { length: 100 }).notNull(),
  data: text("data").default("{}"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const analyticsDailySummary = pgTable("analytics_daily_summary", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  date: date("date").notNull().unique(),
  totalQueries: integer("total_queries").default(0),
  chatQueries: integer("chat_queries").default(0),
  sizingQueries: integer("sizing_queries").default(0),
  prequoteQueries: integer("prequote_queries").default(0),
  ragSearches: integer("rag_searches").default(0),
  totalCost: decimal("total_cost", { precision: 10, scale: 4 }).default("0"),
  avgResponseTime: decimal("avg_response_time", { precision: 10, scale: 2 }).default("0"),
  uniqueUsers: integer("unique_users").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// ============================================
// SCHEMAS DE INSERCIÓN (Zod)
// ============================================

export const insertBackupSchema = createInsertSchema(backups).omit({
  id: true,
  createdAt: true,
});
export type Backup = typeof backups.$inferSelect;
export type InsertBackup = z.infer<typeof insertBackupSchema>;

export const insertDistributorSchema = createInsertSchema(distributors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
});
export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  createdAt: true,
});
export const insertQuoteItemSchema = createInsertSchema(quoteItems).omit({
  id: true,
});
export const insertPurchaseOrderSchema = createInsertSchema(
  purchaseOrders,
).omit({ id: true, createdAt: true });
export const insertPurchaseOrderItemSchema = createInsertSchema(
  purchaseOrderItems,
).omit({ id: true });
export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
});
export const insertProjectUpdateSchema = createInsertSchema(
  projectUpdates,
).omit({ id: true, createdAt: true });
export const insertVerificationCodeSchema = createInsertSchema(
  verificationCodes,
).omit({ id: true, createdAt: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

// NUEVO: Schema para solicitudes de acceso
export const insertAccessRequestSchema = createInsertSchema(
  accessRequests,
).omit({
  id: true,
  status: true,
  reviewedBy: true,
  reviewedAt: true,
  rejectionReason: true,
  assignedRole: true,
  assignedLevel: true,
  registrationToken: true,
  registrationTokenExpires: true,
  createdAt: true,
  updatedAt: true,
});

// FASE 2: Schemas para chat
export const insertChatConversationSchema = createInsertSchema(chatConversations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

// FASE 4: Analytics schemas
export const insertAnalyticsEventSchema = createInsertSchema(analyticsEvents).omit({
  id: true,
  createdAt: true,
});

export const insertAnalyticsDailySummarySchema = createInsertSchema(analyticsDailySummary).omit({
  id: true,
  createdAt: true,
});

// ============================================
// TIPOS TypeScript
// ============================================

export type Distributor = typeof distributors.$inferSelect;
export type InsertDistributor = z.infer<typeof insertDistributorSchema>;
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type ProductCategory = typeof productCategories.$inferSelect;
export type Quote = typeof quotes.$inferSelect;
export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type QuoteItem = typeof quoteItems.$inferSelect;
export type InsertQuoteItem = z.infer<typeof insertQuoteItemSchema>;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type InsertPurchaseOrder = z.infer<typeof insertPurchaseOrderSchema>;
export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type InsertPurchaseOrderItem = z.infer<
  typeof insertPurchaseOrderItemSchema
>;
export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type ProjectUpdate = typeof projectUpdates.$inferSelect;
export type InsertProjectUpdate = z.infer<typeof insertProjectUpdateSchema>;
export type VerificationCode = typeof verificationCodes.$inferSelect;
export type InsertVerificationCode = z.infer<
  typeof insertVerificationCodeSchema
>;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type RebatePeriod = typeof rebatePeriods.$inferSelect;
export type RebateRecord = typeof rebateRecords.$inferSelect;
export type PriceHistory = typeof priceHistory.$inferSelect;
export type ImportBatch = typeof importBatches.$inferSelect;

// NUEVO: Tipos para solicitudes de acceso
export type AccessRequest = typeof accessRequests.$inferSelect;
export type InsertAccessRequest = z.infer<typeof insertAccessRequestSchema>;

// FASE 2: Tipos para chat
export type ChatConversation = typeof chatConversations.$inferSelect;
export type InsertChatConversation = z.infer<typeof insertChatConversationSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

// FASE 4: Tipos para analytics
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type InsertAnalyticsEvent = z.infer<typeof insertAnalyticsEventSchema>;
export type AnalyticsDailySummary = typeof analyticsDailySummary.$inferSelect;
export type InsertAnalyticsDailySummary = z.infer<typeof insertAnalyticsDailySummarySchema>;

// ============================================
// SCHEMAS DE VALIDACIÓN PARA AUTH
// ============================================

// Login con OTP (existente)
export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
});

export const otpVerifySchema = z.object({
  email: z.string().email("Email inválido"),
  code: z.string().length(6, "El código debe tener 6 dígitos"),
});

// NUEVO: Login con contraseña
export const passwordLoginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Contraseña requerida"),
  rememberMe: z.boolean().optional().default(false),
  twoFactorCode: z.string().optional(),
});

// NUEVO: Cambio de contraseña
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Contraseña actual requerida"),
    newPassword: z
      .string()
      .min(8, "Mínimo 8 caracteres")
      .regex(/[A-Z]/, "Debe contener al menos una mayúscula")
      .regex(/[a-z]/, "Debe contener al menos una minúscula")
      .regex(/[0-9]/, "Debe contener al menos un número")
      .regex(/[^A-Za-z0-9]/, "Debe contener al menos un carácter especial"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

// NUEVO: Reset de contraseña
export const requestPasswordResetSchema = z.object({
  email: z.string().email("Email inválido"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string(),
    newPassword: z
      .string()
      .min(8, "Mínimo 8 caracteres")
      .regex(/[A-Z]/, "Debe contener al menos una mayúscula")
      .regex(/[a-z]/, "Debe contener al menos una minúscula")
      .regex(/[0-9]/, "Debe contener al menos un número")
      .regex(/[^A-Za-z0-9]/, "Debe contener al menos un carácter especial"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

// NUEVO: Crear contraseña (primer login después de aprobación)
export const createPasswordSchema = z
  .object({
    token: z.string(),
    password: z
      .string()
      .min(8, "Mínimo 8 caracteres")
      .regex(/[A-Z]/, "Debe contener al menos una mayúscula")
      .regex(/[a-z]/, "Debe contener al menos una minúscula")
      .regex(/[0-9]/, "Debe contener al menos un número")
      .regex(/[^A-Za-z0-9]/, "Debe contener al menos un carácter especial"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export const registerSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "Contraseña debe tener al menos 8 caracteres"),
  phone: z.string().min(10, "Teléfono requerido"),
  companyName: z.string().min(2, "Nombre de empresa requerido"),
  contactName: z.string().min(2, "Nombre de contacto requerido"),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;
export type PasswordLoginInput = z.infer<typeof passwordLoginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type CreatePasswordInput = z.infer<typeof createPasswordSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

// ============================================
// PERMISOS Y ROLES
// ============================================

export const PERMISSIONS = {
  superadmin: [
    "users.create",
    "users.read",
    "users.update",
    "users.delete",
    "users.approve",
    "users.assign_role",
    "users.promote",
    "products.create",
    "products.read",
    "products.update",
    "products.delete",
    "products.import",
    "products.export",
    "prices.update",
    "quotes.create",
    "quotes.read_all",
    "quotes.pdf",
    "orders.create",
    "orders.read_all",
    "orders.update_status",
    "projects.read_all",
    "projects.create",
    "projects.delete",
    "audit.read",
    "settings.manage",
    "reports.view_all",
    "access_requests.manage",
    "export.excel",
    "profile.update",
    "campaigns.send",
  ],
  admin: [
    "users.read",
    "users.approve",
    "users.promote",
    "products.read",
    "quotes.create",
    "quotes.read_all",
    "quotes.pdf",
    "orders.create",
    "orders.read_all",
    "orders.update_status",
    "projects.read_all",
    "projects.create",
    "projects.delete",
    "reports.view_all",
    "access_requests.review",
    "export.excel",
    "profile.update",
    "campaigns.send",
  ],
  distribuidor: [
    "products.read",
    "quotes.create",
    "quotes.read_own",
    "quotes.update_own",
    "quotes.delete_own",
    "quotes.pdf",
    "orders.create",
    "orders.read_own",
    "customers.create",
    "customers.read_own",
    "customers.update_own",
    "projects.create",
    "projects.read_own",
    "projects.update_own",
    "profile.update",
    "export.excel",
  ],
  asociado: [
    "products.read",
    "quotes.create",
    "quotes.read_own",
    "quotes.update_own",
    "quotes.delete_own",
    "quotes.pdf",
    "customers.create",
    "customers.read_own",
    "customers.update_own",
    "projects.create",
    "projects.read_own",
    "projects.update_own",
    "profile.update",
  ],
} as const;

export function hasPermission(role: UserRole, permission: string): boolean {
  if (role === "superadmin") return true;
  const rolePermissions = PERMISSIONS[role];
  return rolePermissions?.includes(permission as any) ?? false;
}

export function isAdminRole(role: UserRole): boolean {
  return role === "superadmin" || role === "admin";
}

export function isDistributorRole(role: UserRole): boolean {
  return role === "distribuidor";
}

export function isAsociadoRole(role: UserRole): boolean {
  return role === "asociado";
}

export function isExternalRole(role: UserRole): boolean {
  return role === "distribuidor" || role === "asociado";
}

// ============================================
// TABLA: CALENDAR EVENTS
// ============================================

export const calendarEventContexts = ["negocio", "personal", "familia"] as const;
export type CalendarEventContext = (typeof calendarEventContexts)[number];

export const calendarEvents = pgTable("calendar_events", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  location: varchar("location", { length: 255 }),
  
  // Fechas y horas
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  allDay: boolean("all_day").default(false),
  
  // Contexto y categorización
  context: varchar("context", { length: 50 }).default("personal"),
  color: varchar("color", { length: 20 }),
  
  // Recurrencia
  isRecurring: boolean("is_recurring").default(false),
  recurrenceRule: varchar("recurrence_rule", { length: 255 }),
  recurrenceEndDate: timestamp("recurrence_end_date"),
  parentEventId: uuid("parent_event_id"),
  
  // Sincronización externa
  googleEventId: varchar("google_event_id", { length: 255 }),
  icalUid: varchar("ical_uid", { length: 255 }),
  externalSource: varchar("external_source", { length: 50 }).default("local"),
  lastSyncedAt: timestamp("last_synced_at"),
  
  // Recordatorios
  reminders: jsonb("reminders").default([]),
  
  // Usuario y metadata
  userId: uuid("user_id").notNull().references(() => distributors.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCalendarEventSchema = createInsertSchema(calendarEvents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type CalendarEvent = typeof calendarEvents.$inferSelect;
export type InsertCalendarEvent = z.infer<typeof insertCalendarEventSchema>;

// Tabla para tokens de Google Calendar por usuario
export const googleCalendarTokens = pgTable("google_calendar_tokens", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => distributors.id).unique(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type GoogleCalendarToken = typeof googleCalendarTokens.$inferSelect;

// ============================================
// CONSTANTES DE NEGOCIO
// ============================================

export const ORDER_STATUSES = {
  PENDING: "pending",
  APPROVED: "approved",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
} as const;

export type OrderStatus = (typeof ORDER_STATUSES)[keyof typeof ORDER_STATUSES];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  processing: "En proceso",
  shipped: "Enviada",
  delivered: "Entregada",
  cancelled: "Cancelada",
};

// NUEVO: Descuentos por nivel de distribuidor
export const DISCOUNT_BY_LEVEL: Record<DistributorLevel, number> = {
  bronce: 30,  // Base inicial
  plata: 35,   // +5%
  oro: 40,     // +10%
  platino: 50, // +20%
  partner: 65, // Máximo
};

export const LEVEL_NAMES: Record<DistributorLevel, string> = {
  bronce: "Bronce",
  plata: "Plata",
  oro: "Oro",
  platino: "Platino",
  partner: "Partner",
};

// ============================================
// TABLA: EMAIL CAMPAIGNS
// ============================================

export const campaignStatuses = [
  "draft",
  "sending",
  "sent",
  "failed",
  "cancelled",
] as const;
export type CampaignStatus = (typeof campaignStatuses)[number];

export const recipientTypes = ["distributors", "customers", "custom"] as const;
export type RecipientType = (typeof recipientTypes)[number];

export const emailCampaigns = pgTable("email_campaigns", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 200 }).notNull(),
  subject: varchar("subject", { length: 200 }).notNull(),
  content: jsonb("content").notNull().default([]),
  htmlContent: text("html_content"),
  recipientType: varchar("recipient_type", { length: 20 }).notNull(),
  recipientIds: jsonb("recipient_ids").default([]),
  totalRecipients: integer("total_recipients").default(0),
  sentCount: integer("sent_count").default(0),
  openedCount: integer("opened_count").default(0),
  clickedCount: integer("clicked_count").default(0),
  failedCount: integer("failed_count").default(0),
  status: varchar("status", { length: 20 }).default("draft"),
  errorLog: text("error_log"),
  sentAt: timestamp("sent_at"),
  sentBy: uuid("sent_by").references(() => distributors.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertEmailCampaignSchema = createInsertSchema(emailCampaigns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertEmailCampaign = z.infer<typeof insertEmailCampaignSchema>;
export type EmailCampaign = typeof emailCampaigns.$inferSelect;

// ============================================
// TABLA: EMAIL CAMPAIGN RECIPIENTS
// ============================================

export const recipientStatuses = ["pending", "sent", "failed", "bounced"] as const;
export type RecipientStatus = (typeof recipientStatuses)[number];

export const emailCampaignRecipients = pgTable("email_campaign_recipients", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: uuid("campaign_id").references(() => emailCampaigns.id, { onDelete: "cascade" }),
  recipientId: uuid("recipient_id"),
  email: varchar("email", { length: 255 }).notNull(),
  name: varchar("name", { length: 200 }),
  recipientType: varchar("recipient_type", { length: 20 }),
  status: varchar("status", { length: 20 }).default("pending"),
  resendId: varchar("resend_id", { length: 100 }),
  sentAt: timestamp("sent_at"),
  errorMessage: text("error_message"),
  retryCount: integer("retry_count").default(0),
});

export const insertEmailCampaignRecipientSchema = createInsertSchema(emailCampaignRecipients).omit({
  id: true,
});
export type InsertEmailCampaignRecipient = z.infer<typeof insertEmailCampaignRecipientSchema>;
export type EmailCampaignRecipient = typeof emailCampaignRecipients.$inferSelect;

// ============================================
// TABLA: CAMPAIGN IMAGES
// ============================================

export const campaignImages = pgTable("campaign_images", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: uuid("campaign_id").references(() => emailCampaigns.id, { onDelete: "cascade" }),
  filename: varchar("filename", { length: 255 }),
  originalName: varchar("original_name", { length: 255 }),
  url: text("url").notNull(),
  size: integer("size"),
  mimeType: varchar("mime_type", { length: 50 }),
  uploadedBy: uuid("uploaded_by").references(() => distributors.id),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

export const insertCampaignImageSchema = createInsertSchema(campaignImages).omit({
  id: true,
  uploadedAt: true,
});
export type InsertCampaignImage = z.infer<typeof insertCampaignImageSchema>;
export type CampaignImage = typeof campaignImages.$inferSelect;

export const BUSINESS_CONFIG = {
  BASE_DISCOUNT_PERCENT: 30,
  PROJECT_BONUS_PERCENT: 5,
  PREPAY_BONUS_PERCENT: 10,
  MAX_DISCOUNT_PERCENT: 65, // Actualizado para Partner
  MIN_MARGIN_PERCENT: 10,
  MAX_MARGIN_PERCENT: 100,
  REBATE_PERCENT: 10,
  MONTHLY_MINIMUM_USD: 10000,
  PROJECT_PROTECTION_DAYS: 90,
  PROJECT_UPDATE_REQUIRED_DAYS: 30,
  OTP_EXPIRY_MINUTES: 10,
  OTP_MAX_ATTEMPTS: 3,
  SESSION_EXPIRY_DAYS: 7,
  SESSION_EXPIRY_DAYS_REMEMBER: 30, // NUEVO: con "recordarme"
  IVA_RATE: 16,
  PASSWORD_RESET_EXPIRY_HOURS: 24, // NUEVO
  REGISTRATION_TOKEN_EXPIRY_DAYS: 7, // NUEVO
  MAX_FAILED_LOGIN_ATTEMPTS: 5, // NUEVO
  ACCOUNT_LOCKOUT_MINUTES: 30, // NUEVO
} as const;

// Descuentos adicionales por nivel (sobre el 50% base de distribuidor)
export const LEVEL_ADDITIONAL_DISCOUNT: Record<DistributorLevel, number> = {
  bronce: 5,
  plata: 7,
  oro: 10,
  platino: 12,
  partner: 15,
};

// Función para calcular descuento según rol y nivel
export function calculateDistributorDiscount(
  role: UserRole,
  distributorLevel: DistributorLevel | null,
): number {
  // Asociado: 30% fijo (base)
  if (role === "asociado") {
    return BUSINESS_CONFIG.BASE_DISCOUNT_PERCENT; // 30%
  }

  // Distribuidor: usa DISCOUNT_BY_LEVEL (30% base para bronce)
  if (role === "distribuidor") {
    return distributorLevel 
      ? DISCOUNT_BY_LEVEL[distributorLevel] 
      : DISCOUNT_BY_LEVEL.bronce; // 30% por defecto
  }

  // Admin/Superadmin: máximo descuento para pruebas
  if (isAdminRole(role)) {
    return BUSINESS_CONFIG.MAX_DISCOUNT_PERCENT;
  }

  return BUSINESS_CONFIG.BASE_DISCOUNT_PERCENT;
}

// Función para obtener el precio de costo
export function calculateCostPrice(listPrice: number, discountPercent: number): number {
  return listPrice * (1 - discountPercent / 100);
}
