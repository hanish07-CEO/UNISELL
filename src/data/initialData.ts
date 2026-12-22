import { ProductItem, OrderItem, AlertItem, ForecastItem, CampaignItem } from '../types';

export const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 'prod-1',
    name: 'Banarasi Silk Saree - Royal Blue',
    sku: 'SAR-BNR-001',
    price: 4299,
    category: 'Sarees',
    stock: 4,
    status: 'live',
    emoji: '🥻',
    platforms: ['A', 'F', 'O'],
    coverText: 'About 5 days',
    salesRevenue: '₹1.8L',
  },
  {
    id: 'prod-2',
    name: 'Cotton Anarkali Kurta Set',
    sku: 'KUR-ANK-002',
    price: 1299,
    category: 'Kurtas',
    stock: 142,
    status: 'live',
    emoji: '👘',
    platforms: ['A', 'F', 'M', 'O'],
    coverText: 'Over a month',
    salesRevenue: '₹1.2L',
  },
  {
    id: 'prod-3',
    name: 'Bridal Lehenga Choli Set',
    sku: 'LEH-BRI-005',
    price: 7499,
    category: 'Ethnic Wear',
    stock: 18,
    status: 'live',
    emoji: '👗',
    platforms: ['A', 'F', 'M'],
    coverText: 'About 12 days',
    salesRevenue: '₹2.1L',
  },
  {
    id: 'prod-4',
    name: 'Handloom Chanderi Dupatta',
    sku: 'DUP-CHA-004',
    price: 1299,
    category: 'Dupattas',
    stock: 0,
    status: 'live',
    emoji: '🧣',
    platforms: ['A', 'O'],
    coverText: 'Out of stock',
    salesRevenue: '₹64K',
  },
  {
    id: 'prod-5',
    name: 'Woollen Shawl - Kashmir Style',
    sku: 'SHA-KSH-006',
    price: 2899,
    category: 'Shawls',
    stock: 6,
    status: 'live',
    emoji: '🧥',
    platforms: ['A', 'F'],
    coverText: 'About 9 days',
    salesRevenue: '₹94K',
  },
  {
    id: 'prod-6',
    name: 'Palazzo Floral Ethnic Set',
    sku: 'PAL-FLR-007',
    price: 899,
    category: 'Bottom Wear',
    stock: 64,
    status: 'live',
    emoji: '🎽',
    platforms: ['M', 'O'],
    coverText: 'Over a month',
    salesRevenue: '₹78K',
  },
  {
    id: 'prod-7',
    name: 'Zari Embroidered Festive Kurta',
    sku: 'KUR-ZAR-008',
    price: 1899,
    category: 'Kurtas',
    stock: 28,
    status: 'draft',
    emoji: '✨',
    platforms: ['A', 'F'],
    coverText: 'About 2 weeks',
    salesRevenue: '₹42K',
  },
];

export const INITIAL_ORDERS: OrderItem[] = [
  {
    id: '#AMZ-8821',
    productName: 'Silk Saree',
    platform: 'Amazon',
    amount: 4299,
    status: 'Delivered',
    date: 'Today, 11:42 AM',
  },
  {
    id: '#FLK-4492',
    productName: 'Cotton Kurta',
    platform: 'Flipkart',
    amount: 899,
    status: 'In Transit',
    date: 'Today, 10:18 AM',
  },
  {
    id: '#MSH-2211',
    productName: 'Ethnic Tops',
    platform: 'Meesho',
    amount: 449,
    status: 'Pending',
    date: 'Today, 09:50 AM',
  },
  {
    id: '#AMZ-8820',
    productName: 'Lehenga Set',
    platform: 'Amazon',
    amount: 7499,
    status: 'Delivered',
    date: 'Yesterday',
  },
  {
    id: '#OND-0091',
    productName: 'Handloom Dupatta',
    platform: 'ONDC',
    amount: 1299,
    status: 'In Transit',
    date: 'Yesterday',
  },
];

export const INITIAL_ALERTS: AlertItem[] = [
  {
    id: 'al-1',
    icon: '⛔',
    title: 'Handloom Chanderi Dupatta is out of stock',
    description: 'Restock it before taking more orders.',
    agent: 'Stock check',
    time: 'now',
    borderColor: '#f56565',
  },
  {
    id: 'al-2',
    icon: '⚠️',
    title: 'Banarasi Silk Saree is running low',
    description: 'Only 4 left.',
    agent: 'Stock check',
    time: 'now',
    borderColor: '#f6a623',
  },
  {
    id: 'al-3',
    icon: '📉',
    title: 'Palazzo Floral Set loses money on Flipkart',
    description: '−₹35 per piece at today\'s price.',
    agent: 'Profit check',
    time: 'now',
    borderColor: '#f56565',
  },
];

export const INITIAL_FORECASTS: ForecastItem[] = [
  { id: 'fc-1', product: 'Handloom Chanderi Dupatta', detail: 'Out of stock.', borderColor: '#f56565' },
  {
    id: 'fc-2',
    product: 'Banarasi Silk Saree',
    detail: '4 left. 24 sold recently, so it should last about 5 days.',
    borderColor: '#f6a623',
  },
  {
    id: 'fc-3',
    product: 'Woollen Shawl',
    detail: '6 left. 20 sold recently, so it should last about 9 days.',
    borderColor: '#f6a623',
  },
];

export const INITIAL_CAMPAIGNS: CampaignItem[] = [
  { id: 'camp-1', name: 'Diwali sale', platform: 'Amazon', date: '2026-10-20', spend: 18000, sales: 82000 },
  { id: 'camp-2', name: 'Wedding season lehengas', platform: 'Flipkart', date: '2026-11-05', spend: 12000, sales: 49000 },
  { id: 'camp-3', name: 'Budget ethnic wear', platform: 'Meesho', date: '2026-11-18', spend: 8000, sales: 26000 },
  { id: 'camp-4', name: 'Winter shawls', platform: 'Amazon', date: '2026-12-01', spend: 10000, sales: 31000 },
  { id: 'camp-5', name: 'Instagram reels', platform: 'Meta Ads', date: '2026-12-08', spend: 5000 },
];

export const REVENUE_TREND_DATA: Record<'7D' | '30D' | '90D', { labels: string[]; current: number[]; previous: number[] }> = {
  '7D': {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    current: [42000, 58000, 51000, 67000, 74000, 89000, 61000],
    previous: [35000, 45000, 42000, 55000, 60000, 72000, 50000],
  },
  '30D': {
    labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
    current: [92000, 108000, 114000, 128000],
    previous: [78000, 89000, 95000, 104000],
  },
  '90D': {
    labels: ['Month 1', 'Month 2', 'Month 3'],
    current: [310000, 368000, 428000],
    previous: [265000, 312000, 361000],
  },
};

export const PLATFORM_SALES_DATA: Record<'Monthly' | 'Quarterly' | 'Yearly', {
  labels: string[];
  amazon: number[];
  flipkart: number[];
  meesho: number[];
  ondc: number[];
}> = {
  Monthly: {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    amazon: [120, 145, 132, 160, 178, 190, 210, 188, 220, 265, 310, 280],
    flipkart: [80, 95, 88, 110, 120, 135, 145, 128, 155, 180, 200, 175],
    meesho: [40, 55, 48, 62, 68, 75, 80, 72, 85, 95, 110, 98],
    ondc: [10, 18, 22, 28, 32, 38, 44, 40, 48, 55, 65, 58],
  },
  Quarterly: {
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    amazon: [397, 528, 618, 855],
    flipkart: [263, 365, 428, 555],
    meesho: [143, 205, 237, 303],
    ondc: [50, 98, 132, 178],
  },
  Yearly: {
    labels: ['2023', '2024', '2025', '2026 (Proj)'],
    amazon: [1120, 1680, 2398, 3240],
    flipkart: [740, 1120, 1611, 2180],
    meesho: [410, 640, 888, 1190],
    ondc: [65, 190, 458, 820],
  },
};
