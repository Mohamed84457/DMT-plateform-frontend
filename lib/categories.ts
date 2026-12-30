import type {
  Category,
  CategoryParentRef,
  CategoryRef,
  CategoryWithSubcategories,
} from "@/types/api";

function compareCategories(a: Category, b: Category): number {
  const orderDiff = (a.order ?? 0) - (b.order ?? 0);
  if (orderDiff !== 0) return orderDiff;
  return a.name.localeCompare(b.name, "ar");
}

export function getCategoryParentId(
  category: { parentId?: CategoryParentRef | string | null } | null | undefined,
): string | null {
  if (!category?.parentId) return null;
  return typeof category.parentId === "string"
    ? category.parentId
    : category.parentId._id;
}

export interface CategoryTreeResult {
  superCategories: CategoryWithSubcategories[];
  orphanSubcategories: Category[];
}

export function buildCategoryTree(categories: Category[]): CategoryTreeResult {
  const sorted = [...categories].sort(compareCategories);
  const superMap = new Map<string, CategoryWithSubcategories>();
  const superCategories: CategoryWithSubcategories[] = [];
  const orphanSubcategories: Category[] = [];

  for (const cat of sorted) {
    if (!getCategoryParentId(cat)) {
      const node: CategoryWithSubcategories = { ...cat, subcategories: [] };
      superMap.set(cat._id, node);
      superCategories.push(node);
    }
  }

  for (const cat of sorted) {
    const parentId = getCategoryParentId(cat);
    if (!parentId) continue;
    const parent = superMap.get(parentId);
    if (parent) {
      parent.subcategories.push(cat);
    } else {
      orphanSubcategories.push(cat);
    }
  }

  return { superCategories, orphanSubcategories };
}

export function getSuperCategories(categories: Category[]): Category[] {
  return categories.filter((c) => !getCategoryParentId(c)).sort(compareCategories);
}

export function getCategoryBreadcrumb(
  category: Category | undefined,
  categories: Category[],
): { parent: Category | null; current: Category | null } {
  if (!category) return { parent: null, current: null };
  const parentId = getCategoryParentId(category);
  const parent = parentId ? (categories.find((c) => c._id === parentId) ?? null) : null;
  return { parent, current: category };
}

export function isCategoryOrChildActive(
  decodedPathname: string,
  superCategory: CategoryWithSubcategories,
): boolean {
  if (decodedPathname === `/category/${superCategory.slug}`) return true;
  return superCategory.subcategories.some(
    (sub) => decodedPathname === `/category/${sub.slug}`,
  );
}

export function getProductCategoryInfo(
  categoryId: CategoryRef | string | null | undefined,
  categories: Category[] = [],
): {
  parent: CategoryParentRef | null;
  category: CategoryRef | null;
  label: string;
} {
  if (!categoryId) {
    return { parent: null, category: null, label: "" };
  }

  let category: CategoryRef | null = null;
  if (typeof categoryId === "object") {
    category = categoryId;
  } else {
    const found = categories.find((c) => c._id === categoryId);
    if (found) {
      category = {
        _id: found._id,
        name: found.name,
        slug: found.slug,
        parentId: found.parentId ?? null,
      };
    }
  }

  if (!category) {
    return { parent: null, category: null, label: "" };
  }

  let parent: CategoryParentRef | null = null;
  if (category.parentId && typeof category.parentId === "object") {
    parent = category.parentId;
  } else {
    const parentId = getCategoryParentId(category);
    if (parentId) {
      const foundParent = categories.find((c) => c._id === parentId);
      if (foundParent) {
        parent = {
          _id: foundParent._id,
          name: foundParent.name,
          slug: foundParent.slug,
        };
      }
    }
  }

  const label = parent ? `${parent.name} / ${category.name}` : category.name;
  return { parent, category, label };
}
