export interface MenuCategory {
  id: string;
  documentId: string;
  name: string;
  icon_emoji: string | null;
  sort_order: number | null;
  restaurant_id: string;
}

export interface MenuImage {
  url: string;
  label: string;
  alternative_text: string | null;
}

export interface MenuItemSummary {
  id: string;
  documentId: string;
  name: string;
  price: number | null;
  image: MenuImage | null;
}

export interface MenuItem {
  id: string;
  documentId: string;
  name: string;
  description: string;
  price: number | null;
  is_available: boolean;
  is_demo?: boolean;
  status_badge: 'best_seller' | 'chefs_choice' | 'none';
  spice_level: 'mild' | 'medium' | 'hot' | null;
  is_halal: boolean;
  is_vegetarian: boolean;
  is_vegan: boolean;
  restaurant_id: string;
  category: MenuCategory | null;
  image: MenuImage | null;
  images: MenuImage[];
  inclusions: Array<{ label: string }>;
  suggested_addons: MenuItemSummary[];
}

export interface MenuResponse {
  categories: MenuCategory[];
  items: MenuItem[];
}
