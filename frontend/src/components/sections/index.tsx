import HeroSection from "./HeroSection";
import ValuePropsSection from "./ValuePropsSection";
import FeaturedSliderSection from "./FeaturedSliderSection";
import BestSellersSection from "./BestSellersSection";
import CategoriesSection from "./CategoriesSection";
import LatestProductsSection from "./LatestProductsSection";
import PromoBannerSection from "./PromoBannerSection";
import NewsletterSection from "./NewsletterSection";
import TestimonialsSection from "./TestimonialsSection";
import RichTextSection from "./RichTextSection";
import ProductCatalogSection from "./ProductCatalogSection";
import type { HomeSectionKind } from "@/types";

type SectionRenderer = (props: { config: any }) => JSX.Element | null;

export const SECTION_REGISTRY: Record<HomeSectionKind, SectionRenderer> = {
  hero: HeroSection,
  "value-props": ValuePropsSection,
  "featured-slider": FeaturedSliderSection,
  "best-sellers": BestSellersSection,
  categories: CategoriesSection,
  "latest-products": LatestProductsSection,
  "promo-banner": PromoBannerSection,
  newsletter: NewsletterSection,
  testimonials: TestimonialsSection,
  "rich-text": RichTextSection,
  "product-catalog": ProductCatalogSection,
};

export const SECTION_META: Record<
  HomeSectionKind,
  { label: string; description: string; configurable: boolean }
> = {
  hero: { label: "Hero", description: "Top-of-page banner with CTA buttons.", configurable: true },
  "value-props": { label: "Value props", description: "3-column USP/feature row.", configurable: true },
  "featured-slider": { label: "Featured slider", description: "Auto-rotating hero slider of admin-flagged featured products.", configurable: true },
  "best-sellers": { label: "Best sellers", description: "Top-selling products card strip.", configurable: true },
  categories: { label: "Categories grid", description: "Browse-by-category tiles.", configurable: true },
  "latest-products": { label: "Latest products", description: "Grid of newest items.", configurable: true },
  "promo-banner": { label: "Promo banner", description: "Full-width marketing banner with CTA.", configurable: true },
  newsletter: { label: "Newsletter", description: "Email signup form.", configurable: true },
  testimonials: { label: "Testimonials", description: "Customer reviews / quotes.", configurable: true },
  "rich-text": { label: "Rich text", description: "Free-form HTML block (for promo, copy...).", configurable: true },
  "product-catalog": {
    label: "Product catalog",
    description: "Filterable product grid pinned to a category (shop page).",
    configurable: true,
  },
};
