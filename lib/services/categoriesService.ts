import { AdminCategory } from "./adminData";
import { ServiceResponse } from "./productsService";
import {
  getAdminCategoriesAction,
  saveCategoryAction,
  deleteCategoryAction,
  SaveCategoryInput,
} from "../../app/admin/categories/actions";

export const categoriesService = {
  async getAll(): Promise<ServiceResponse<AdminCategory[]>> {
    const res = await getAdminCategoriesAction();
    if (res.success && res.data) {
      return {
        data: res.data,
        source: res.source || "local_preview",
        isPermanent: res.source === "supabase",
      };
    }
    throw new Error(res.error || "Failed to load categories.");
  },

  async create(cat: SaveCategoryInput): Promise<ServiceResponse<AdminCategory>> {
    const res = await saveCategoryAction(cat);
    if (res.success && res.data) {
      return {
        data: res.data,
        source: res.source || "local_preview",
        isPermanent: res.source === "supabase",
      };
    }
    throw new Error(res.error || "Failed to create category.");
  },

  async update(id: string, updates: Partial<SaveCategoryInput>): Promise<ServiceResponse<AdminCategory>> {
    const res = await saveCategoryAction({ ...updates, id });
    if (res.success && res.data) {
      return {
        data: res.data,
        source: res.source || "local_preview",
        isPermanent: res.source === "supabase",
      };
    }
    throw new Error(res.error || "Failed to update category.");
  },

  async delete(id: string): Promise<ServiceResponse<boolean>> {
    const res = await deleteCategoryAction(id);
    if (res.success) {
      return {
        data: true,
        source: res.source || "local_preview",
        isPermanent: res.source === "supabase",
      };
    }
    throw new Error(res.error || "Failed to delete category.");
  },
};
