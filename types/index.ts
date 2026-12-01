export type AgeGroup = "Baby (0-24M)" | "Toddler (2-4Y)" | "Kids (5-12Y)";

export const ALLOWED_PRODUCT_CATEGORIES = [
  "Dresses & Outfits",
  "Toys & Games",
  "Accessories",
] as const;

export type ProductCategoryName = (typeof ALLOWED_PRODUCT_CATEGORIES)[number];

export type Category = "All" | ProductCategoryName;

export type Gender = "All" | "Girls" | "Boys" | "Gender Neutral";

export interface ColorSwatch {
  name: string;
  hex: string;
  tailwindClass: string;
  image?: string;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategoryName | string;
  categories?: Category[];
  categoryId?: string;
  ageGroup: AgeGroup;
  ageGroups?: AgeGroup[];
  gender: Gender;
  genders?: Gender[];
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  badge?: "Bestseller" | "Organic" | "Sale" | "New" | "Staff Pick" | string;
  images: string[];
  colors: ColorSwatch[];
  sizes: string[];
  description: string;
  features: string[];
  material: string;
  careInstructions: string;
  inStock: boolean;
  stock?: number;
}

export interface FilterState {
  searchQuery: string;
  category: Category;
  ageGroups: AgeGroup[];
  gender: Gender;
  sizes: string[];
  colors: string[];
  priceRange: [number, number];
  sortBy: "featured" | "price-asc" | "price-desc" | "rating" | "newest";
}

export interface CartItem {
  id: string;
  product: Product;
  selectedColor: ColorSwatch;
  selectedSize: string;
  quantity: number;
}

