export type ProductCondition =
  | "Neuf"
  | "Comme neuf"
  | "Bon état"
  | "Correct"
  | "Satisfaisant";

export interface Product {
  id: number;
  title: string;
  price: number;
  imageUrl: string;
  category: string;
  condition: ProductCondition;
}

export type ProductStatus =
  | "brouillon"
  | "en_moderation"
  | "approuve"
  | "rejete"
  | "vendu";

export interface SellerProduct {
  _id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: ProductCondition;
  images: string[];
  stock: number;
  status: ProductStatus;
  seller: string | { _id: string; name: string };
  location: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFormData {
  title: string;
  description: string;
  price: number;
  category: string;
  condition: ProductCondition;
  stock: number;
  location: string;
  images?: FileList | null;
}
