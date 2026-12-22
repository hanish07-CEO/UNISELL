export type PageView = 'landing' | 'login' | 'dashboard' | 'offline';

export type DashboardScreen = 'overview' | 'products' | 'orders' | 'profit' | 'inventory' | 'analytics' | 'campaigns';

export type PlatformCode = 'A' | 'F' | 'M' | 'O';

export interface ProductItem {
  id: string;
  name: string;
  sku: string;
  price: number;
  category: string;
  stock: number;
  status: 'live' | 'draft';
  emoji: string;
  platforms: PlatformCode[];
  /** How long the stock should last. Sample products only; real ones are worked out from orders. */
  coverText?: string;
  salesRevenue?: string;
  /** Other SKUs (lower case) this product uses on marketplaces, linked during an order import. */
  skuAliases?: string[];
  /** What one piece costs the seller. Unset means not filled in yet. */
  costPrice?: number;
  packagingCost?: number;
  /** GST rate already included in the selling price. */
  gstPercent?: number;
  /** Extra details the seller gives the Mapping Agent. */
  details?: ProductDetails;
  /** Marketplace-specific listings written by the Mapping Agent (editable). */
  listings?: MarketplaceListings;
}

export interface ProductDetails {
  brand: string;
  color: string;
  sizes: string[];
  material: string;
  mrp?: number;
  description: string;
  imageUrls: string[];
  /** Who it's for: Women, Men, Girls, Boys or Unisex. */
  gender?: string;
  /** Woven, Knitted or Not sure. Decides the HSN chapter for apparel. */
  construction?: string;
}

export interface MarketplaceListing {
  title: string;
  bullets: string[];
  description: string;
  keywords: string[];
}

export interface MarketplaceListings {
  amazon?: MarketplaceListing;
  flipkart?: MarketplaceListing;
  meesho?: MarketplaceListing;
  /** AI suggestion only. The seller must confirm HSN and GST before using them. */
  hsnSuggestion?: string;
  hsnNote?: string;
  hsnConfidence?: 'high' | 'medium' | 'low';
  generatedAt?: string;
}

export type OrderPlatform = 'Amazon' | 'Flipkart' | 'Meesho' | 'ONDC';
export type OrderStatus = 'Delivered' | 'In Transit' | 'Pending' | 'Returned' | 'Cancelled';

export interface MarketplaceFees {
  /** Percent of the selling price. */
  commission: number;
  /** The rest are rupees per order. */
  fixed: number;
  shipping: number;
  returnShipping: number;
}
/** A marketplace that's missing here hasn't been filled in. */
export type StoreFees = Partial<Record<OrderPlatform, MarketplaceFees>>;

export interface OrderItem {
  id: string;
  productName: string;
  platform: OrderPlatform;
  /** Order total in rupees. */
  amount: number;
  status: OrderStatus;
  /** YYYY-MM-DD for a seller's own orders; free text for sample orders. */
  date: string;
  quantity?: number;
  productId?: string;
  category?: string;
  /** Whether this order's units come out of the product's stock. */
  takesStock?: boolean;
  /** Units actually taken, when there wasn't enough stock for the whole order. */
  stockTaken?: number;
  /** The marketplace's ID for this order line. Set on imported orders. */
  lineId?: string;
  /** The report had no price, so the amount is the product's own price. */
  priceEstimated?: boolean;
}

/** The seller's own store, kept safe while they look at the sample store. */
export interface OwnStore {
  products: ProductItem[];
  campaigns: CampaignItem[];
  orders: OrderItem[];
  fees?: StoreFees;
}

export interface AlertItem {
  id: string;
  icon: string;
  title: string;
  description: string;
  agent: string;
  time: string;
  borderColor: string;
}

export interface ForecastItem {
  id: string;
  product: string;
  detail: string;
  borderColor: string;
}

/** An ad the seller runs themselves and logs here. */
export interface CampaignItem {
  id: string;
  name: string;
  platform: OrderPlatform | 'Meta Ads' | 'Google Ads';
  /** Start date, YYYY-MM-DD. */
  date: string;
  /** Both in rupees. Sales is unset until the seller knows it. */
  spend: number;
  sales?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  time: string;
}

export interface UserProfile {
  name: string;
  email: string;
  businessName: string;
  plan: string;
  emailVerified: boolean;
}
