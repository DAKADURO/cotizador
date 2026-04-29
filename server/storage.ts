import { eq, and, desc, sql, gte, or, gt, inArray, like } from "drizzle-orm";
import { db } from "./db";
import {
  distributors,
  customers,
  products,
  quotes,
  quoteItems,
  purchaseOrders,
  purchaseOrderItems,
  sessions,
  projects,
  projectUpdates,
  notifications,
  rebatePeriods,
  rebateRecords,
  auditLogs,
  verificationCodes,
  backups,
  priceHistory,
  importBatches,
  chatConversations,
  chatMessages,
  accessRequests,
  BUSINESS_CONFIG,
  type Distributor,
  type InsertDistributor,
  type Customer,
  type InsertCustomer,
  type Product,
  type InsertProduct,
  type Quote,
  type InsertQuote,
  type QuoteItem,
  type InsertQuoteItem,
  type PurchaseOrder,
  type InsertPurchaseOrder,
  type PurchaseOrderItem,
  type InsertPurchaseOrderItem,
  type Project,
  type InsertProject,
  type ProjectUpdate,
  type InsertProjectUpdate,
  type Notification,
  type InsertNotification,
} from "@shared/schema";
import { randomBytes } from "crypto";
import logger from "./utils/logger";
const storageLog = logger.child({ module: "storage" });

// ── Enterprise Pagination ──────────────────────────────────────────────
export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function parsePagination(query: Record<string, any>): PaginationParams {
  return {
    page: Math.max(1, parseInt(query.page) || 1),
    limit: Math.min(100, Math.max(1, parseInt(query.limit) || 20)),
    sortBy: query.sortBy || "createdAt",
    sortOrder: query.sortOrder === "asc" ? "asc" : "desc",
  };
}

export interface IStorage {
  getDistributorByEmail(email: string): Promise<Distributor | undefined>;
  getDistributorById(id: string): Promise<Distributor | undefined>;
  createDistributor(data: InsertDistributor): Promise<Distributor>;
  updateDistributor(id: string, data: Partial<InsertDistributor>): Promise<Distributor | undefined>;
  deleteDistributor(id: string): Promise<void>;
  getAllDistributors(): Promise<Distributor[]>;
  getPendingDistributors(): Promise<Distributor[]>;

  createSession(distributorId: string): Promise<string>;
  getSessionDistributor(token: string): Promise<Distributor | undefined>;
  deleteSession(token: string): Promise<void>;

  getCustomersByDistributor(distributorId: string): Promise<Customer[]>;
  getCustomerById(id: string): Promise<Customer | undefined>;
  createCustomer(data: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | undefined>;
  deleteCustomer(id: string): Promise<void>;

  getAllProducts(): Promise<Product[]>;
  getProductById(id: string): Promise<Product | undefined>;
  getProductsByIds(ids: string[]): Promise<Map<string, Product>>;
  createProduct(data: InsertProduct): Promise<Product>;

  getQuotesByDistributor(distributorId: string): Promise<Quote[]>;
  getAllQuotes(): Promise<Quote[]>;
  getQuoteById(id: string): Promise<Quote | undefined>;
  createQuote(data: InsertQuote): Promise<Quote>;
  updateQuote(id: string, data: Partial<InsertQuote>): Promise<Quote | undefined>;
  getQuoteItems(quoteId: string): Promise<QuoteItem[]>;
  createQuoteItem(data: InsertQuoteItem): Promise<QuoteItem>;
  deleteQuoteItems(quoteId: string): Promise<void>;
  getNextQuoteNumber(): Promise<string>;

  getPurchaseOrdersByDistributor(distributorId: string): Promise<PurchaseOrder[]>;
  getAllPurchaseOrders(): Promise<PurchaseOrder[]>;
  getPurchaseOrderById(id: string): Promise<PurchaseOrder | undefined>;
  createPurchaseOrder(data: InsertPurchaseOrder): Promise<PurchaseOrder>;
  updatePurchaseOrderStatus(id: string, status: string): Promise<PurchaseOrder | undefined>;
  getPurchaseOrderItems(orderId: string): Promise<PurchaseOrderItem[]>;
  createPurchaseOrderItem(data: InsertPurchaseOrderItem): Promise<PurchaseOrderItem>;
  getNextOrderNumber(): Promise<string>;

  getProjectsByDistributor(distributorId: string): Promise<Project[]>;
  getAllProjects(): Promise<Project[]>;
  getProjectById(id: string): Promise<Project | undefined>;
  createProject(data: InsertProject): Promise<Project>;
  updateProject(id: string, data: Partial<InsertProject>): Promise<Project | undefined>;
  getNextProjectNumber(): Promise<string>;
  checkProjectDuplicate(phone: string, email: string | null): Promise<Project | null>;
  getProjectUpdates(projectId: string): Promise<ProjectUpdate[]>;
  createProjectUpdate(data: InsertProjectUpdate): Promise<ProjectUpdate>;

  getNotificationsByUser(userId: string): Promise<Notification[]>;
  createNotification(data: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;

  getDashboardStats(distributorId: string): Promise<{
    quotesThisMonth: number;
    pendingQuotes: number;
    pendingOrders: number;
    totalCustomers: number;
    activeProjects: number;
  }>;

  getAdminDashboardStats(): Promise<{
    totalDistributors: number;
    pendingApprovals: number;
    quotesThisMonth: number;
    ordersThisMonth: number;
    activeProjects: number;
  }>;

  // Paginated methods
  getAllProductsPaginated(params: PaginationParams, search?: string): Promise<PaginatedResult<Product>>;
  getCustomersByDistributorPaginated(
    distributorId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<Customer>>;
  getNotificationsByUserPaginated(userId: string, params: PaginationParams): Promise<PaginatedResult<Notification>>;
  getAllQuotesPaginated(params: PaginationParams): Promise<PaginatedResult<Quote>>;
  getQuotesByDistributorPaginated(distributorId: string, params: PaginationParams): Promise<PaginatedResult<Quote>>;
  getAllPurchaseOrdersPaginated(params: PaginationParams): Promise<PaginatedResult<PurchaseOrder>>;
  getPurchaseOrdersByDistributorPaginated(
    distributorId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<PurchaseOrder>>;
  getAllProjectsPaginated(params: PaginationParams): Promise<PaginatedResult<Project>>;
  getProjectsByDistributorPaginated(distributorId: string, params: PaginationParams): Promise<PaginatedResult<Project>>;
  getNotificationById(id: string): Promise<Notification | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getDistributorByEmail(email: string): Promise<Distributor | undefined> {
    const [result] = await db.select().from(distributors).where(eq(distributors.email, email.toLowerCase())).limit(1);
    return result;
  }

  async getDistributorById(id: string): Promise<Distributor | undefined> {
    const [result] = await db.select().from(distributors).where(eq(distributors.id, id)).limit(1);
    return result;
  }

  async createDistributor(data: InsertDistributor): Promise<Distributor> {
    const [result] = await db
      .insert(distributors)
      .values({
        ...data,
        email: data.email.toLowerCase(),
      })
      .returning();
    return result;
  }

  async updateDistributor(id: string, data: Partial<InsertDistributor>): Promise<Distributor | undefined> {
    const updateData = { ...data, updatedAt: new Date() };
    if (data.email) {
      updateData.email = data.email.toLowerCase();
    }
    const [result] = await db.update(distributors).set(updateData).where(eq(distributors.id, id)).returning();
    return result;
  }

  async deleteDistributor(id: string): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        storageLog.info({ userId: id }, "Starting user deletion");

        await tx.delete(auditLogs).where(eq(auditLogs.userId, id));
        storageLog.info({ userId: id }, "audit_logs deleted");

        await tx.delete(sessions).where(eq(sessions.distributorId, id));
        storageLog.info({ userId: id }, "sessions deleted");

        await tx.delete(verificationCodes).where(eq(verificationCodes.distributorId, id));
        storageLog.info({ userId: id }, "verification_codes deleted");

        await tx.delete(notifications).where(eq(notifications.userId, id));
        storageLog.info({ userId: id }, "notifications deleted");

        await tx.delete(rebateRecords).where(eq(rebateRecords.distributorId, id));
        storageLog.info({ userId: id }, "rebate_records deleted");

        await tx.delete(backups).where(eq(backups.createdBy, id));
        storageLog.info({ userId: id }, "backups deleted");

        await tx.delete(priceHistory).where(eq(priceHistory.changedBy, id));
        storageLog.info({ userId: id }, "price_history deleted");

        await tx.delete(importBatches).where(eq(importBatches.uploadedBy, id));
        storageLog.info({ userId: id }, "import_batches deleted");

        await tx.update(accessRequests).set({ reviewedBy: null }).where(eq(accessRequests.reviewedBy, id));
        storageLog.info({ userId: id }, "access_requests updated");

        const userConversations = await tx
          .select({ id: chatConversations.id })
          .from(chatConversations)
          .where(eq(chatConversations.userId, id));
        for (const conv of userConversations) {
          await tx.delete(chatMessages).where(eq(chatMessages.conversationId, conv.id));
        }
        await tx.delete(chatConversations).where(eq(chatConversations.userId, id));
        storageLog.info({ userId: id }, "chat deleted");

        const userQuotes = await tx.select({ id: quotes.id }).from(quotes).where(eq(quotes.distributorId, id));
        for (const quote of userQuotes) {
          await tx.delete(quoteItems).where(eq(quoteItems.quoteId, quote.id));
        }
        await tx.delete(quotes).where(eq(quotes.distributorId, id));
        storageLog.info({ userId: id }, "quotes deleted");

        const userOrders = await tx
          .select({ id: purchaseOrders.id })
          .from(purchaseOrders)
          .where(eq(purchaseOrders.distributorId, id));
        for (const order of userOrders) {
          await tx.delete(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, order.id));
        }
        await tx.delete(purchaseOrders).where(eq(purchaseOrders.distributorId, id));
        storageLog.info({ userId: id }, "purchase_orders deleted");

        const userProjects = await tx.select({ id: projects.id }).from(projects).where(eq(projects.distributorId, id));
        for (const project of userProjects) {
          await tx.delete(projectUpdates).where(eq(projectUpdates.projectId, project.id));
        }
        await tx.delete(projects).where(eq(projects.distributorId, id));
        storageLog.info({ userId: id }, "projects deleted");

        await tx.delete(customers).where(eq(customers.distributorId, id));
        storageLog.info({ userId: id }, "customers deleted");

        await tx.delete(distributors).where(eq(distributors.id, id));
        storageLog.info({ userId: id }, "User deleted successfully");
      });
    } catch (error) {
      storageLog.error({ err: error, userId: id }, "Error deleting user");
      throw error;
    }
  }

  async getAllDistributors(): Promise<Distributor[]> {
    return db.select().from(distributors).orderBy(desc(distributors.createdAt));
  }

  async getPendingDistributors(): Promise<Distributor[]> {
    return db
      .select()
      .from(distributors)
      .where(eq(distributors.status, "pending"))
      .orderBy(desc(distributors.createdAt));
  }

  async createSession(distributorId: string): Promise<string> {
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + BUSINESS_CONFIG.SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    await db.insert(sessions).values({ distributorId, token, expiresAt });
    return token;
  }

  async getSessionDistributor(token: string): Promise<Distributor | undefined> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.token, token), gte(sessions.expiresAt, new Date())))
      .limit(1);

    if (!session) return undefined;
    return this.getDistributorById(session.distributorId!);
  }

  async deleteSession(token: string): Promise<void> {
    const { deleteCachedSession } = await import("./services/session-cache");
    await deleteCachedSession(token);
    await db.delete(sessions).where(eq(sessions.token, token));
  }

  async getCustomersByDistributor(distributorId: string): Promise<Customer[]> {
    return db
      .select()
      .from(customers)
      .where(eq(customers.distributorId, distributorId))
      .orderBy(desc(customers.createdAt));
  }

  async getCustomerById(id: string): Promise<Customer | undefined> {
    const [result] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return result;
  }

  async createCustomer(data: InsertCustomer): Promise<Customer> {
    const [result] = await db.insert(customers).values(data).returning();
    return result;
  }

  async updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | undefined> {
    const [result] = await db.update(customers).set(data).where(eq(customers.id, id)).returning();
    return result;
  }

  async deleteCustomer(id: string): Promise<void> {
    await db.delete(customers).where(eq(customers.id, id));
  }

  async getAllProducts(): Promise<Product[]> {
    return db.select().from(products).where(eq(products.isActive, true)).orderBy(products.itemCode);
  }

  async getProductById(id: string): Promise<Product | undefined> {
    const [result] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return result;
  }

  async getProductsByIds(ids: string[]): Promise<Map<string, Product>> {
    if (ids.length === 0) return new Map();
    const result = await db.select().from(products).where(inArray(products.id, ids));
    return new Map(result.map((p) => [p.id, p]));
  }

  async createProduct(data: InsertProduct): Promise<Product> {
    const [result] = await db.insert(products).values(data).returning();
    return result;
  }

  async getQuotesByDistributor(distributorId: string): Promise<Quote[]> {
    return db.select().from(quotes).where(eq(quotes.distributorId, distributorId)).orderBy(desc(quotes.createdAt));
  }

  async getAllQuotes(): Promise<Quote[]> {
    return db.select().from(quotes).orderBy(desc(quotes.createdAt));
  }

  async getQuoteById(id: string): Promise<Quote | undefined> {
    const [result] = await db.select().from(quotes).where(eq(quotes.id, id)).limit(1);
    return result;
  }

  async createQuote(data: InsertQuote): Promise<Quote> {
    const [result] = await db.insert(quotes).values(data).returning();
    return result;
  }

  async updateQuote(id: string, data: Partial<InsertQuote>): Promise<Quote | undefined> {
    const [result] = await db.update(quotes).set(data).where(eq(quotes.id, id)).returning();
    return result;
  }

  async getQuoteItems(quoteId: string): Promise<QuoteItem[]> {
    return db.select().from(quoteItems).where(eq(quoteItems.quoteId, quoteId));
  }

  async createQuoteItem(data: InsertQuoteItem): Promise<QuoteItem> {
    const [result] = await db.insert(quoteItems).values(data).returning();
    return result;
  }

  async deleteQuoteItems(quoteId: string): Promise<void> {
    await db.delete(quoteItems).where(eq(quoteItems.quoteId, quoteId));
  }

  async getNextQuoteNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(quotes)
      .where(sql`EXTRACT(YEAR FROM ${quotes.createdAt}) = ${year}`);
    const count = Number(result?.count || 0) + 1;
    return `COT-${year}-${count.toString().padStart(5, "0")}`;
  }

  async getPurchaseOrdersByDistributor(distributorId: string): Promise<PurchaseOrder[]> {
    return db
      .select()
      .from(purchaseOrders)
      .where(eq(purchaseOrders.distributorId, distributorId))
      .orderBy(desc(purchaseOrders.createdAt));
  }

  async getAllPurchaseOrders(): Promise<PurchaseOrder[]> {
    return db.select().from(purchaseOrders).orderBy(desc(purchaseOrders.createdAt));
  }

  async getPurchaseOrderById(id: string): Promise<PurchaseOrder | undefined> {
    const [result] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, id)).limit(1);
    return result;
  }

  async createPurchaseOrder(data: InsertPurchaseOrder): Promise<PurchaseOrder> {
    const [result] = await db.insert(purchaseOrders).values(data).returning();
    return result;
  }

  async updatePurchaseOrderStatus(id: string, status: string): Promise<PurchaseOrder | undefined> {
    const [result] = await db.update(purchaseOrders).set({ status }).where(eq(purchaseOrders.id, id)).returning();
    return result;
  }

  async getPurchaseOrderItems(orderId: string): Promise<PurchaseOrderItem[]> {
    return db.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, orderId));
  }

  async createPurchaseOrderItem(data: InsertPurchaseOrderItem): Promise<PurchaseOrderItem> {
    const [result] = await db.insert(purchaseOrderItems).values(data).returning();
    return result;
  }

  async getNextOrderNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(purchaseOrders)
      .where(sql`EXTRACT(YEAR FROM ${purchaseOrders.createdAt}) = ${year}`);
    const count = Number(result?.count || 0) + 1;
    return `PO-${year}-${count.toString().padStart(5, "0")}`;
  }

  async getProjectsByDistributor(distributorId: string): Promise<Project[]> {
    return db
      .select()
      .from(projects)
      .where(eq(projects.distributorId, distributorId))
      .orderBy(desc(projects.createdAt));
  }

  async getAllProjects(): Promise<Project[]> {
    return db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async getProjectById(id: string): Promise<Project | undefined> {
    const [result] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    return result;
  }

  async createProject(data: InsertProject): Promise<Project> {
    const [result] = await db.insert(projects).values(data).returning();
    return result;
  }

  async updateProject(id: string, data: Partial<InsertProject>): Promise<Project | undefined> {
    const [result] = await db
      .update(projects)
      .set({
        ...data,
        lastUpdateAt: new Date(),
      })
      .where(eq(projects.id, id))
      .returning();
    return result;
  }

  async getNextProjectNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(projects)
      .where(sql`EXTRACT(YEAR FROM ${projects.createdAt}) = ${year}`);
    const count = Number(result?.count || 0) + 1;
    return `PROY-${year}-${count.toString().padStart(5, "0")}`;
  }

  async checkProjectDuplicate(phone: string, email: string | null): Promise<Project | null> {
    const today = new Date().toISOString().split("T")[0];
    const conditions = [eq(projects.customerPhone, phone)];

    if (email) {
      conditions.push(eq(projects.customerEmail, email));
    }

    const [result] = await db
      .select()
      .from(projects)
      .where(
        and(
          or(...conditions),
          or(eq(projects.status, "active"), eq(projects.status, "quoted")),
          gt(projects.protectionExpiresAt, today),
        ),
      )
      .limit(1);

    return result || null;
  }

  async getProjectUpdates(projectId: string): Promise<ProjectUpdate[]> {
    return db
      .select()
      .from(projectUpdates)
      .where(eq(projectUpdates.projectId, projectId))
      .orderBy(desc(projectUpdates.createdAt));
  }

  async createProjectUpdate(data: InsertProjectUpdate): Promise<ProjectUpdate> {
    const [result] = await db.insert(projectUpdates).values(data).returning();

    const nextUpdateDate = new Date();
    nextUpdateDate.setDate(nextUpdateDate.getDate() + BUSINESS_CONFIG.PROJECT_UPDATE_REQUIRED_DAYS);
    await db
      .update(projects)
      .set({
        lastUpdateAt: new Date(),
        nextUpdateRequiredAt: nextUpdateDate.toISOString().split("T")[0],
      })
      .where(eq(projects.id, data.projectId!));

    return result;
  }

  async getNotificationsByUser(userId: string): Promise<Notification[]> {
    return db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async createNotification(data: InsertNotification): Promise<Notification> {
    const [result] = await db.insert(notifications).values(data).returning();
    return result;
  }

  async markNotificationRead(id: string): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, userId));
  }

  async getDashboardStats(distributorId: string) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [quotesThisMonthResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(quotes)
      .where(and(eq(quotes.distributorId, distributorId), gte(quotes.createdAt, startOfMonth)));

    const [pendingQuotesResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(quotes)
      .where(and(eq(quotes.distributorId, distributorId), eq(quotes.status, "draft")));

    const [pendingOrdersResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(purchaseOrders)
      .where(and(eq(purchaseOrders.distributorId, distributorId), eq(purchaseOrders.status, "pending")));

    const [totalCustomersResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(customers)
      .where(eq(customers.distributorId, distributorId));

    const [activeProjectsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(projects)
      .where(and(eq(projects.distributorId, distributorId), eq(projects.status, "active")));

    return {
      quotesThisMonth: Number(quotesThisMonthResult?.count || 0),
      pendingQuotes: Number(pendingQuotesResult?.count || 0),
      pendingOrders: Number(pendingOrdersResult?.count || 0),
      totalCustomers: Number(totalCustomersResult?.count || 0),
      activeProjects: Number(activeProjectsResult?.count || 0),
    };
  }

  async getAdminDashboardStats() {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [totalDistributorsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(distributors)
      .where(or(eq(distributors.role, "distributor"), eq(distributors.role, "distributor_vip")));

    const [pendingApprovalsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(distributors)
      .where(eq(distributors.status, "pending"));

    const [quotesThisMonthResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(quotes)
      .where(gte(quotes.createdAt, startOfMonth));

    const [ordersThisMonthResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(purchaseOrders)
      .where(gte(purchaseOrders.createdAt, startOfMonth));

    const [activeProjectsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(projects)
      .where(eq(projects.status, "active"));

    return {
      totalDistributors: Number(totalDistributorsResult?.count || 0),
      pendingApprovals: Number(pendingApprovalsResult?.count || 0),
      quotesThisMonth: Number(quotesThisMonthResult?.count || 0),
      ordersThisMonth: Number(ordersThisMonthResult?.count || 0),
      activeProjects: Number(activeProjectsResult?.count || 0),
    };
  }

  // ── Paginated Methods ──────────────────────────────────────────────────
  async getAllProductsPaginated(params: PaginationParams, search?: string): Promise<PaginatedResult<Product>> {
    const { page, limit } = params;
    const offset = (page - 1) * limit;
    const conditions = [eq(products.isActive, true)];
    if (search) {
      conditions.push(or(like(products.itemCode, `%${search}%`), like(products.description, `%${search}%`))!);
    }
    const where = conditions.length > 1 ? and(...conditions) : conditions[0];
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(where);
    const total = Number(countResult?.count || 0);
    const data = await db.select().from(products).where(where).orderBy(products.itemCode).limit(limit).offset(offset);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getCustomersByDistributorPaginated(
    distributorId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<Customer>> {
    const { page, limit } = params;
    const offset = (page - 1) * limit;
    const where = eq(customers.distributorId, distributorId);
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(customers)
      .where(where);
    const total = Number(countResult?.count || 0);
    const data = await db
      .select()
      .from(customers)
      .where(where)
      .orderBy(desc(customers.createdAt))
      .limit(limit)
      .offset(offset);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getNotificationsByUserPaginated(
    userId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<Notification>> {
    const { page, limit } = params;
    const offset = (page - 1) * limit;
    const where = eq(notifications.userId, userId);
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(where);
    const total = Number(countResult?.count || 0);
    const data = await db
      .select()
      .from(notifications)
      .where(where)
      .orderBy(desc(notifications.createdAt))
      .limit(limit)
      .offset(offset);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getAllQuotesPaginated(params: PaginationParams): Promise<PaginatedResult<Quote>> {
    const { page, limit } = params;
    const offset = (page - 1) * limit;
    const [countResult] = await db.select({ count: sql<number>`count(*)` }).from(quotes);
    const total = Number(countResult?.count || 0);
    const data = await db.select().from(quotes).orderBy(desc(quotes.createdAt)).limit(limit).offset(offset);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getQuotesByDistributorPaginated(
    distributorId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<Quote>> {
    const { page, limit } = params;
    const offset = (page - 1) * limit;
    const where = eq(quotes.distributorId, distributorId);
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(quotes)
      .where(where);
    const total = Number(countResult?.count || 0);
    const data = await db
      .select()
      .from(quotes)
      .where(where)
      .orderBy(desc(quotes.createdAt))
      .limit(limit)
      .offset(offset);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getAllPurchaseOrdersPaginated(params: PaginationParams): Promise<PaginatedResult<PurchaseOrder>> {
    const { page, limit } = params;
    const offset = (page - 1) * limit;
    const [countResult] = await db.select({ count: sql<number>`count(*)` }).from(purchaseOrders);
    const total = Number(countResult?.count || 0);
    const data = await db
      .select()
      .from(purchaseOrders)
      .orderBy(desc(purchaseOrders.createdAt))
      .limit(limit)
      .offset(offset);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getPurchaseOrdersByDistributorPaginated(
    distributorId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<PurchaseOrder>> {
    const { page, limit } = params;
    const offset = (page - 1) * limit;
    const where = eq(purchaseOrders.distributorId, distributorId);
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(purchaseOrders)
      .where(where);
    const total = Number(countResult?.count || 0);
    const data = await db
      .select()
      .from(purchaseOrders)
      .where(where)
      .orderBy(desc(purchaseOrders.createdAt))
      .limit(limit)
      .offset(offset);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getAllProjectsPaginated(params: PaginationParams): Promise<PaginatedResult<Project>> {
    const { page, limit } = params;
    const offset = (page - 1) * limit;
    const [countResult] = await db.select({ count: sql<number>`count(*)` }).from(projects);
    const total = Number(countResult?.count || 0);
    const data = await db.select().from(projects).orderBy(desc(projects.createdAt)).limit(limit).offset(offset);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getProjectsByDistributorPaginated(
    distributorId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<Project>> {
    const { page, limit } = params;
    const offset = (page - 1) * limit;
    const where = eq(projects.distributorId, distributorId);
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(projects)
      .where(where);
    const total = Number(countResult?.count || 0);
    const data = await db
      .select()
      .from(projects)
      .where(where)
      .orderBy(desc(projects.createdAt))
      .limit(limit)
      .offset(offset);
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getNotificationById(id: string): Promise<Notification | undefined> {
    const [result] = await db.select().from(notifications).where(eq(notifications.id, id)).limit(1);
    return result;
  }
}

export const storage = new DatabaseStorage();
