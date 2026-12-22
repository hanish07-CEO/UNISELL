import React, { useState } from 'react';
import type { PlatformCode, ProductItem } from '../types';
import { readAmount } from '../lib/profit';

interface Props {
  /** Null when adding a new product. */
  product: ProductItem | null;
  products: ProductItem[];
  onSave: (product: ProductItem) => void;
  onDelete: (id: string) => void;
  onOpenListings: (id: string) => void;
  onClose: () => void;
}

const inputCls =
  'w-full bg-[#161d2e] border border-white/10 focus:border-[#c9a84c] rounded-lg px-3.5 py-2 text-xs text-[#e8e6e0] outline-none';
const labelCls = 'block text-xs text-[#a8aab8] mb-1';

const CATEGORIES: { name: string; emoji: string }[] = [
  { name: 'Kurtas', emoji: '👘' },
  { name: 'Sarees', emoji: '🥻' },
  { name: 'Lehengas', emoji: '👗' },
  { name: 'Ethnic Wear', emoji: '👘' },
  { name: 'Dupattas', emoji: '🧣' },
  { name: 'Shawls', emoji: '🧥' },
  { name: 'Tops and T-shirts', emoji: '👕' },
  { name: 'Bottom Wear', emoji: '👖' },
  { name: 'Footwear', emoji: '👟' },
  { name: 'Jewellery', emoji: '💍' },
  { name: 'Bags', emoji: '👜' },
  { name: 'Beauty', emoji: '🧴' },
  { name: 'Home and Kitchen', emoji: '🏠' },
  { name: 'Other', emoji: '📦' },
];
const MARKETPLACES: { code: PlatformCode; name: string }[] = [
  { code: 'A', name: 'Amazon' },
  { code: 'F', name: 'Flipkart' },
  { code: 'M', name: 'Meesho' },
  { code: 'O', name: 'ONDC' },
];

function newSku(category: string, products: ProductItem[]): string {
  const used = new Set(products.map((p) => p.sku.toUpperCase()));
  for (;;) {
    const sku = `UNI-${category.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!used.has(sku)) return sku;
  }
}

export const ProductForm: React.FC<Props> = ({ product, products, onSave, onDelete, onOpenListings, onClose }) => {
  const [name, setName] = useState(product?.name ?? '');
  const [sku, setSku] = useState(product?.sku ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [stock, setStock] = useState(product ? String(product.stock) : '');
  const [category, setCategory] = useState(product?.category ?? CATEGORIES[0].name);
  const [platforms, setPlatforms] = useState<PlatformCode[]>(product?.platforms ?? ['A', 'F', 'M', 'O']);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const categories = CATEGORIES.some((c) => c.name === category)
    ? CATEGORIES
    : [{ name: category, emoji: product?.emoji ?? '📦' }, ...CATEGORIES];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const rupees = readAmount(price);
    const units = readAmount(stock, 1_000_000);
    const code = sku.trim().toUpperCase();
    if (!name.trim()) return setError('Enter the product name.');
    if (!rupees) return setError('Enter the selling price in rupees.');
    if (units === undefined || units === null || !Number.isInteger(units)) {
      return setError('Enter how many you have in stock. Use 0 if there are none.');
    }
    if (!platforms.length) return setError('Pick at least one marketplace.');
    if (code && products.some((p) => p.id !== product?.id && p.sku.toUpperCase() === code)) {
      return setError(`You already have a product with the SKU ${code}.`);
    }
    onSave({
      ...(product ?? { id: `prod-${Date.now()}`, status: 'live' as const }),
      name: name.trim().slice(0, 200),
      sku: code || product?.sku || newSku(category, products),
      price: rupees,
      stock: units,
      category,
      emoji:
        product && product.category === category
          ? product.emoji
          : (CATEGORIES.find((c) => c.name === category)?.emoji ?? '📦'),
      platforms,
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-[#090d18]/85 backdrop-blur-xs flex items-center justify-center z-[2000] p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product ? 'Edit product' : 'Add a product'}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#0f1420] border border-[#c9a84c]/35 rounded-2xl p-6 sm:p-8 w-full max-w-md max-h-[92vh] overflow-y-auto relative shadow-2xl"
      >
        <button
          type="button"
          aria-label="Close product window"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#161d2e] border border-white/8 text-[#a8aab8] hover:text-[#c9a84c] flex items-center justify-center cursor-pointer"
        >
          ✕
        </button>
        <h3 className="font-serif-display text-2xl font-bold mb-4 pr-8">{product ? 'Edit product' : 'Add a product'}</h3>

        <form onSubmit={submit} className="space-y-3.5">
          <div>
            <label htmlFor="prod-name" className={labelCls}>Product name</label>
            <input
              id="prod-name"
              className={inputCls}
              value={name}
              placeholder="e.g. Mirror Work Cotton Kurti"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prod-price" className={labelCls}>Selling price (₹)</label>
              <input
                id="prod-price"
                inputMode="decimal"
                className={inputCls}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="prod-stock" className={labelCls}>Pieces in stock</label>
              <input
                id="prod-stock"
                inputMode="numeric"
                className={inputCls}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prod-category" className={labelCls}>Category</label>
              <select
                id="prod-category"
                className={inputCls}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prod-sku" className={labelCls}>SKU (optional)</label>
              <input id="prod-sku" className={inputCls} maxLength={40} value={sku} onChange={(e) => setSku(e.target.value)} />
            </div>
          </div>
          <p className="text-[0.7rem] text-[#a8aab8]">
            Already selling this? Use the same SKU as your seller account, so imported orders match by themselves.
          </p>
          <fieldset className="border-none p-0">
            <legend className={labelCls}>Where you sell it</legend>
            <div className="grid grid-cols-2 gap-2">
              {MARKETPLACES.map((m) => (
                <label key={m.code} className="flex items-center gap-2 text-xs text-[#e8e6e0] cursor-pointer py-1">
                  <input
                    type="checkbox"
                    checked={platforms.includes(m.code)}
                    onChange={() =>
                      setPlatforms((prev) =>
                        prev.includes(m.code) ? prev.filter((c) => c !== m.code) : [...prev, m.code]
                      )
                    }
                  />
                  {m.name}
                </label>
              ))}
            </div>
          </fieldset>
          {error && <div role="alert" className="text-xs text-[#f56565]">{error}</div>}
          <button
            type="submit"
            className="w-full bg-[#c9a84c] hover:bg-[#e8c97a] text-[#090d18] font-bold py-3 rounded-lg text-xs cursor-pointer border-none"
          >
            {product ? 'Save changes' : 'Save product'}
          </button>
        </form>

        {product && (
          <div className="mt-4 pt-4 border-t border-white/8 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpenListings(product.id)}
              className="bg-transparent border-none p-0 text-xs text-[#c9a84c] underline cursor-pointer"
            >
              {product.listings ? 'Open its listings' : 'Write its listings'}
            </button>
            <button
              type="button"
              onClick={() => (confirming ? onDelete(product.id) : setConfirming(true))}
              onBlur={() => setConfirming(false)}
              className={`bg-transparent border-none p-0 text-xs cursor-pointer ${
                confirming ? 'text-[#f56565] font-semibold' : 'text-[#a8aab8]'
              }`}
            >
              {confirming ? 'Tap again to delete' : 'Delete product'}
            </button>
            {confirming && (
              <p className="basis-full text-[0.7rem] text-[#a8aab8] m-0">
                Its orders stay in your sales, but their profit can&apos;t be worked out any more.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
