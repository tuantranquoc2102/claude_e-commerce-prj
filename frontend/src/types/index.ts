export type ProductType = "physical" | "digital";

export type TranslationsMap = Record<string, Record<string, string>>;

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  parent_id: number | null;
  position: number;
  depth: number;
  created_at: string;
  translations?: Record<string, Record<string, string>>;
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
  created_at: string;
  translations?: TranslationsMap;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  type: ProductType;
  price: number;
  image_url: string;
  images: string[];
  stock: number;
  digital_filename: string | null;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  categories: Category[];
  tags: Tag[];
  translations?: TranslationsMap;
}

export interface CartItem {
  id: number;
  product: Product;
  quantity: number;
}

export interface Cart {
  id: number;
  items: CartItem[];
  subtotal: number;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  is_admin: boolean;
  is_active: boolean;
  phone: string;
  avatar_url: string;
  bio: string;
  locale: string;
  accept_marketing: boolean;
  accept_order_emails: boolean;
  email_verified_at: string | null;
  phone_verified_at: string | null;
  created_at: string;
}

export interface Address {
  id: number;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default_shipping: boolean;
  is_default_billing: boolean;
  created_at: string;
}

export interface BankAccount {
  id: number;
  bank_name: string;
  bank_bin: string;
  account_number: string;
  account_holder: string;
  branch: string;
  is_default: boolean;
  created_at: string;
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "fulfilled"
  | "cancelled"
  | "refunded";

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  product_type: ProductType;
  unit_price: number;
  quantity: number;
}

export type PaymentMethod = "paypal" | "demo" | "momo" | "bank_qr";

export interface Order {
  id: number;
  user_id: number;
  status: OrderStatus;
  total: number;
  paypal_order_id: string | null;
  payment_method: PaymentMethod;
  payment_ref: string | null;
  shipping_address: string | null;
  created_at: string;
  items: OrderItem[];
}

export interface Stats {
  total_users: number;
  total_products: number;
  total_orders: number;
  revenue: number;
  pending_orders: number;
}

export type FooterColumnKind = "text" | "links" | "social" | "map" | "mixed";

export type SocialPlatform =
  | "facebook"
  | "twitter"
  | "instagram"
  | "linkedin"
  | "youtube"
  | "tiktok"
  | "github"
  | "email"
  | "phone"
  | "messenger"
  | "zalo"
  | "whatsapp";

export interface FooterLink {
  label: string;
  url: string;
}

export interface FooterSocial {
  platform: SocialPlatform;
  url: string;
  label: string;
}

export interface FooterColumn {
  title: string;
  kind: FooterColumnKind;
  content: string;
  links: FooterLink[];
  social: FooterSocial[];
  map_embed: string;
}

export interface FooterConfig {
  columns_count: 2 | 3 | 4;
  columns: FooterColumn[];
  bottom_text: string;
}

export interface PageMenuItem {
  id: number;
  title: string;
  slug: string;
  children: PageMenuItem[];
}

export interface PageDetail {
  id: number;
  title: string;
  subtitle: string;
  show_header: boolean;
  slug: string;
  content: string;
  sections?: PageSection[];
  parent_id: number | null;
  show_in_menu: boolean;
  position: number;
  is_published: boolean;
  depth: number;
  created_at: string;
  updated_at: string;
  translations?: TranslationsMap;
}

export interface AdminPage extends PageDetail {}

export interface FAQItem {
  id: number;
  category_id: number;
  question: string;
  answer: string;
  position: number;
  is_published: boolean;
  created_at: string;
  translations?: TranslationsMap;
}

export interface FAQCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  position: number;
  created_at: string;
  translations?: TranslationsMap;
}

export interface FAQCategoryWithItems extends FAQCategory {
  items: FAQItem[];
}

export type BlogLayout = "row" | "block" | "card";

export interface BlogPostListItem {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  thumbnail_url: string;
  published_at: string | null;
  created_at: string;
  translations?: TranslationsMap;
}

export interface BlogPost extends BlogPostListItem {
  content: string;
  is_published: boolean;
  position: number;
  updated_at: string;
}

export interface BlogConfig {
  layout: BlogLayout;
  title: string;
  subtitle: string;
  page_size: number;
}

export type HomeSectionKind =
  | "hero"
  | "value-props"
  | "featured-slider"
  | "best-sellers"
  | "categories"
  | "latest-products"
  | "promo-banner"
  | "newsletter"
  | "testimonials"
  | "rich-text"
  | "product-catalog";

export interface HomeSection {
  id: string;
  kind: HomeSectionKind;
  enabled: boolean;
  config: Record<string, any>;
}

export interface HomeConfig {
  sections: HomeSection[];
}

export type PageSectionKind = HomeSectionKind;
export type PageSection = HomeSection;

