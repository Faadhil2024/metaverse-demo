// Client-safe types for seller-created AR showcases.
export type DisplayMode = "still" | "rotate";

export type Showcase = {
  id: string;
  ownerEmail: string;
  ownerName: string;
  title: string;
  tagline: string;
  price: number; // USD, >= MIN_PRICE
  category: string;
  story: string;
  image: string; // data URL (demo only — no object storage)
  displayMode: DisplayMode;
  likes: number;
  views: number;
  createdAt: string;
};

export const showcaseCategories = ["Furniture", "Fashion", "Art", "Home", "Electronics", "Food", "Other"] as const;

export const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: value % 1 === 0 ? 0 : 2 }).format(value);
