import { db } from "../../db";
import { productCategories, categoryVisibility, productAuditLog, distributors, products } from "@shared/schema";
import { eq, and, sql, inArray } from "drizzle-orm";

interface CustomField {
  name: string;
  label: string;
  type: "text" | "number" | "boolean" | "select";
  required: boolean;
  options?: string[];
}

interface CategoryWithProductCount {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  customFields: CustomField[];
  isActive: boolean | null;
  sortOrder: number | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  productCount: number;
}

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function getAllCategories(): Promise<CategoryWithProductCount[]> {
  const categoriesResult = await db
    .select()
    .from(productCategories)
    .orderBy(productCategories.sortOrder, productCategories.name);

  const result: CategoryWithProductCount[] = [];

  for (const cat of categoriesResult) {
    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(eq(products.categoryId, cat.id));

    result.push({
      ...cat,
      customFields: (cat.customFields as CustomField[]) || [],
      productCount: countResult[0]?.count || 0,
    });
  }

  return result;
}

export async function getVisibleCategories(
  userId: string,
  userRole: string
): Promise<CategoryWithProductCount[]> {
  if (userRole === "superadmin" || userRole === "admin") {
    return getAllCategories();
  }

  const allCategories = await getAllCategories();
  const visibilityRecords = await db
    .select()
    .from(categoryVisibility)
    .where(eq(categoryVisibility.userId, userId));

  const hiddenCategoryIds = new Set(
    visibilityRecords.filter((v) => !v.isVisible).map((v) => v.categoryId)
  );

  return allCategories.filter(
    (cat) => cat.isActive && !hiddenCategoryIds.has(cat.id)
  );
}

export async function getCategoryById(
  categoryId: string
): Promise<CategoryWithProductCount | null> {
  const result = await db
    .select()
    .from(productCategories)
    .where(eq(productCategories.id, categoryId))
    .limit(1);

  if (!result[0]) return null;

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.categoryId, categoryId));

  return {
    ...result[0],
    customFields: (result[0].customFields as CustomField[]) || [],
    productCount: countResult[0]?.count || 0,
  };
}

export async function getCategoryBySlug(
  slug: string
): Promise<CategoryWithProductCount | null> {
  const result = await db
    .select()
    .from(productCategories)
    .where(eq(productCategories.slug, slug))
    .limit(1);

  if (!result[0]) return null;

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.categoryId, result[0].id));

  return {
    ...result[0],
    customFields: (result[0].customFields as CustomField[]) || [],
    productCount: countResult[0]?.count || 0,
  };
}

export async function createCategory(data: {
  name: string;
  description?: string;
  icon?: string;
  customFields?: CustomField[];
  userId?: string;
}): Promise<CategoryWithProductCount> {
  const slug = generateSlug(data.name);

  const result = await db
    .insert(productCategories)
    .values({
      name: data.name,
      slug,
      description: data.description || null,
      icon: data.icon || null,
      customFields: data.customFields || [],
      isActive: true,
      sortOrder: 0,
      createdBy: data.userId || null,
      updatedBy: data.userId || null,
    })
    .returning();

  if (data.userId) {
    await db.insert(productAuditLog).values({
      entityType: "category",
      entityId: result[0].id,
      action: "create",
      changes: { created: data },
      userId: data.userId,
    });
  }

  return {
    ...result[0],
    customFields: (result[0].customFields as CustomField[]) || [],
    productCount: 0,
  };
}

export async function updateCategory(
  categoryId: string,
  data: {
    name?: string;
    description?: string;
    icon?: string;
    customFields?: CustomField[];
    isActive?: boolean;
    sortOrder?: number;
    userId?: string;
  }
): Promise<CategoryWithProductCount | null> {
  const existing = await getCategoryById(categoryId);
  if (!existing) return null;

  const updateData: Record<string, unknown> = {
    updatedAt: new Date(),
    updatedBy: data.userId || null,
  };

  if (data.name !== undefined) {
    updateData.name = data.name;
    updateData.slug = generateSlug(data.name);
  }
  if (data.description !== undefined) updateData.description = data.description;
  if (data.icon !== undefined) updateData.icon = data.icon;
  if (data.customFields !== undefined) updateData.customFields = data.customFields;
  if (data.isActive !== undefined) updateData.isActive = data.isActive;
  if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;

  const result = await db
    .update(productCategories)
    .set(updateData)
    .where(eq(productCategories.id, categoryId))
    .returning();

  if (data.userId) {
    const changes: Record<string, { old: unknown; new: unknown }> = {};
    if (data.name !== undefined && data.name !== existing.name) {
      changes.name = { old: existing.name, new: data.name };
    }
    if (data.description !== undefined && data.description !== existing.description) {
      changes.description = { old: existing.description, new: data.description };
    }
    if (data.isActive !== undefined && data.isActive !== existing.isActive) {
      changes.isActive = { old: existing.isActive, new: data.isActive };
    }

    if (Object.keys(changes).length > 0) {
      await db.insert(productAuditLog).values({
        entityType: "category",
        entityId: categoryId,
        action: "update",
        changes,
        userId: data.userId,
      });
    }
  }

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.categoryId, categoryId));

  return {
    ...result[0],
    customFields: (result[0].customFields as CustomField[]) || [],
    productCount: countResult[0]?.count || 0,
  };
}

export async function deleteCategory(
  categoryId: string,
  userId?: string
): Promise<boolean> {
  const existing = await getCategoryById(categoryId);
  if (!existing) return false;

  if (existing.productCount > 0) {
    throw new Error(
      `No se puede eliminar: la categoría tiene ${existing.productCount} productos asociados`
    );
  }

  await db.delete(categoryVisibility).where(eq(categoryVisibility.categoryId, categoryId));

  await db.delete(productCategories).where(eq(productCategories.id, categoryId));

  if (userId) {
    await db.insert(productAuditLog).values({
      entityType: "category",
      entityId: categoryId,
      action: "delete",
      changes: { deleted: existing },
      userId,
    });
  }

  return true;
}

export async function setCategoryVisibility(
  categoryId: string,
  userId: string,
  isVisible: boolean
): Promise<void> {
  const existing = await db
    .select()
    .from(categoryVisibility)
    .where(
      and(
        eq(categoryVisibility.categoryId, categoryId),
        eq(categoryVisibility.userId, userId)
      )
    )
    .limit(1);

  if (existing[0]) {
    await db
      .update(categoryVisibility)
      .set({ isVisible, updatedAt: new Date() })
      .where(eq(categoryVisibility.id, existing[0].id));
  } else {
    await db.insert(categoryVisibility).values({
      categoryId,
      userId,
      isVisible,
    });
  }
}

export async function getUsersWithVisibility(categoryId: string): Promise<
  Array<{
    userId: string;
    email: string;
    companyName: string;
    role: string;
    isVisible: boolean;
  }>
> {
  const users = await db
    .select({
      id: distributors.id,
      email: distributors.email,
      companyName: distributors.companyName,
      role: distributors.role,
    })
    .from(distributors)
    .where(eq(distributors.status, "active"));

  const visibilityRecords = await db
    .select()
    .from(categoryVisibility)
    .where(eq(categoryVisibility.categoryId, categoryId));

  const visibilityMap = new Map(
    visibilityRecords.map((v) => [v.userId, v.isVisible])
  );

  return users.map((user) => ({
    userId: user.id,
    email: user.email,
    companyName: user.companyName,
    role: user.role,
    isVisible: visibilityMap.get(user.id) !== false,
  }));
}

export const categoryService = {
  getAllCategories,
  getVisibleCategories,
  getCategoryById,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
  setCategoryVisibility,
  getUsersWithVisibility,
};
