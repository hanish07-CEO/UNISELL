import React, { useEffect, useState } from 'react';
import type {
  ProductItem,
  ProductDetails,
  MarketplaceListing,
  MarketplaceListings,
} from '../types';
import { apiFetch } from '../lib/firebase';
import { isPhotoUploadConfigured, MAX_PHOTOS, parsePhotoLinks } from '../lib/photos';
import { PhotoUploader } from './PhotoUploader';
import { isVagueMaterial } from '../lib/material';

type Market = 'amazon' | 'flipkart' | 'meesho';

const MARKETS: { id: Market; label: string; color: string }[] = [
  { id: 'amazon', label: 'Amazon', color: '#ff9900' },
  { id: 'flipkart', label: 'Flipkart', color: '#2874f0' },
  { id: 'meesho', label: 'Meesho', color: '#e94560' },
];

interface Props {
  product: ProductItem;
  onClose: () => void;
  onSave: (updated: ProductItem, message?: string) => void;
}

const inputCls =
  'w-full bg-[#161d2e] border border-white/10 focus:border-[#c9a84c] rounded-lg px-3 py-2 text-xs text-[#e8e6e0] outline-none';
const labelCls = 'block text-[0.7rem] text-[#7a7d8a] mb-1';

// ---------------------------------------------------------------------------
// CSV export: one row per size. Column names follow each marketplace's common
// listing fields; sellers paste the rows into the category template they
// download from their seller portal.
// ---------------------------------------------------------------------------
function csvCell(v: unknown): string {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(filename: string, header: string[], rows: unknown[][]) {
  const text = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  // BOM so Excel opens ₹ and Hindi text correctly.
  const blob = new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportMarket(market: Market, p: ProductItem, d: ProductDetails, l: MarketplaceListing, hsn: string) {
  const sizes = d.sizes.length ? d.sizes : [''];
  const sku = (size: string) => (size ? `${p.sku}-${size.toUpperCase().replace(/\s+/g, '')}` : p.sku);
  const mrp = d.mrp && d.mrp >= p.price ? d.mrp : p.price;
  // Spread stock across sizes; the first sizes get any remainder.
  const base = Math.floor(p.stock / sizes.length);
  const extra = p.stock % sizes.length;
  const qtyFor = (i: number) => base + (i < extra ? 1 : 0);
  const color = titleCase(d.color);
  const material = isVagueMaterial(d.material) ? '' : titleCase(d.material);
  const gender = d.gender || '';
  const imgs = d.imageUrls;
  const slug = p.sku.toLowerCase();

  if (market === 'amazon') {
    const header = [
      'item_sku', 'parent_sku', 'item_name', 'brand_name', 'product_description',
      'bullet_point1', 'bullet_point2', 'bullet_point3', 'bullet_point4', 'bullet_point5',
      'generic_keywords', 'standard_price', 'maximum_retail_price', 'quantity',
      'color_name', 'size_name', 'material_type', 'department_name', 'hsn_code',
      'main_image_url', 'other_image_url1', 'other_image_url2', 'other_image_url3',
    ];
    // Amazon limits search terms to 250 bytes.
    let keywords = '';
    for (const k of l.keywords) {
      const next = keywords ? `${keywords} ${k}` : k;
      if (new TextEncoder().encode(next).length > 249) break;
      keywords = next;
    }
    const bullets = l.bullets.filter((b) => b.trim());
    const rows = sizes.map((s, i) => [
      sku(s), sizes.length > 1 ? p.sku : '', l.title, d.brand, l.description,
      ...[0, 1, 2, 3, 4].map((n) => bullets[n] || ''),
      keywords, p.price, mrp, qtyFor(i),
      color, s, material, gender, hsn,
      imgs[0] || '', imgs[1] || '', imgs[2] || '', imgs[3] || '',
    ]);
    downloadCsv(`${slug}-amazon.csv`, header, rows);
  } else if (market === 'flipkart') {
    const header = [
      'Seller SKU ID', 'Product Title', 'Brand', 'Key Features', 'Description', 'Search Keywords',
      'MRP (INR)', 'Your Selling Price (INR)', 'Stock', 'Colour', 'Size', 'Fabric', 'Ideal For', 'HSN',
      'Main Image URL', 'Other Image URL 1', 'Other Image URL 2', 'Other Image URL 3',
    ];
    const rows = sizes.map((s, i) => [
      sku(s), l.title, d.brand, l.bullets.filter((b) => b.trim()).join(' | '), l.description, l.keywords.join(', '),
      mrp, p.price, qtyFor(i), color, s, material, gender, hsn,
      imgs[0] || '', imgs[1] || '', imgs[2] || '', imgs[3] || '',
    ]);
    downloadCsv(`${slug}-flipkart.csv`, header, rows);
  } else {
    const header = [
      'Product SKU', 'Product Name', 'Brand', 'Description', 'Highlights', 'MRP', 'Price', 'Inventory',
      'Colour', 'Size', 'Fabric', 'Gender', 'HSN Code', 'Image 1', 'Image 2', 'Image 3', 'Image 4',
    ];
    const rows = sizes.map((s, i) => [
      sku(s), l.title, d.brand, l.description, l.bullets.filter((b) => b.trim()).join(' | '), mrp, p.price, qtyFor(i),
      color, s, material, gender, hsn, imgs[0] || '', imgs[1] || '', imgs[2] || '', imgs[3] || '',
    ]);
    downloadCsv(`${slug}-meesho.csv`, header, rows);
  }
}

// Brands sellers often type by mistake. Listing someone else's brand gets accounts suspended.
const WELL_KNOWN_BRANDS = [
  'h&m', 'h & m', 'hm', 'zara', 'nike', 'adidas', 'puma', 'reebok', "levi's", 'levis', 'biba', 'w for woman',
  'fabindia', 'manyavar', 'allen solly', 'van heusen', 'peter england', 'louis philippe', 'raymond', 'aurelia',
  'libas', 'max', 'pantaloons', 'westside', 'uniqlo', 'gucci', 'louis vuitton', 'tommy hilfiger', 'us polo',
  'u.s. polo assn.', 'jockey', 'wrogn', 'roadster', 'hrx', 'sabyasachi', 'global desi', 'soch', 'meena bazaar',
];
const isWellKnownBrand = (b: string) => WELL_KNOWN_BRANDS.includes(b.trim().toLowerCase());

const titleCase = (t: string) =>
  t
    .toLowerCase()
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .trim();

const EMPTY_LISTING: MarketplaceListing = { title: '', bullets: [], description: '', keywords: [] };

export const MappingAgentModal: React.FC<Props> = ({ product, onClose, onSave }) => {
  const [details, setDetails] = useState<ProductDetails>(
    product.details ?? {
      brand: '',
      color: '',
      sizes: [],
      material: '',
      mrp: undefined,
      description: '',
      imageUrls: [],
    }
  );
  const [sizesText, setSizesText] = useState((product.details?.sizes ?? []).join(', '));
  const [imagesText, setImagesText] = useState((product.details?.imageUrls ?? []).join('\n'));
  const [markets, setMarkets] = useState<Market[]>(() => {
    const m: Market[] = [];
    if (product.platforms.includes('A')) m.push('amazon');
    if (product.platforms.includes('F')) m.push('flipkart');
    if (product.platforms.includes('M')) m.push('meesho');
    return m.length ? m : ['amazon', 'flipkart', 'meesho'];
  });
  const [listings, setListings] = useState<MarketplaceListings | null>(product.listings ?? null);
  const [tab, setTab] = useState<Market>(markets[0] ?? 'amazon');
  const [hsn, setHsn] = useState(product.listings?.hsnSuggestion ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'details' | 'review'>(product.listings ? 'review' : 'details');

  const parsedDetails = (): ProductDetails => ({
    ...details,
    sizes: sizesText
      .split(/[,/]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12),
    imageUrls: parsePhotoLinks(imagesText),
  });

  // Save photos as soon as they change, so closing the window doesn't lose an upload.
  const [photoSaves, setPhotoSaves] = useState(0);
  const [uploading, setUploading] = useState(false);
  const setPhotos = (update: (current: string[]) => string[]) => {
    setImagesText((text) => update(parsePhotoLinks(text)).join('\n'));
    setPhotoSaves((n) => n + 1);
  };
  useEffect(() => {
    if (!photoSaves) return;
    onSave({ ...product, details: parsedDetails() }, '✓ Photos updated.');
    // Runs only when photos change; reads the latest form values from this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoSaves]);

  const generate = async () => {
    setError('');
    if (!markets.length) {
      setError('Pick at least one marketplace.');
      return;
    }
    const d = parsedDetails();
    setDetails(d);
    setLoading(true);
    try {
      const res = await apiFetch('/api/mapping-agent', {
        method: 'POST',
        body: JSON.stringify({
          name: product.name,
          category: product.category,
          price: product.price,
          mrp: d.mrp,
          brand: d.brand,
          color: d.color,
          sizes: d.sizes,
          material: d.material,
          description: d.description,
          gender: d.gender,
          construction: d.construction,
          platforms: markets,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.listings) {
        setError(data.error || 'The AI could not write the listings. Please try again.');
        return;
      }
      setListings(data.listings);
      setHsn(data.listings.hsnSuggestion || '');
      setTab(markets[0]);
      setStep('review');
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const current: MarketplaceListing = (listings && listings[tab]) || EMPTY_LISTING;
  const updateCurrent = (patch: Partial<MarketplaceListing>) =>
    setListings((prev) => ({ ...(prev ?? {}), [tab]: { ...current, ...patch } }));

  const save = (close: boolean) => {
    const d = parsedDetails();
    onSave({
      ...product,
      details: d,
      listings: listings ? { ...listings, hsnSuggestion: hsn } : undefined,
    });
    if (close) onClose();
  };

  const exportCurrent = () => {
    const l = listings?.[tab];
    if (!l) return;
    exportMarket(tab, product, parsedDetails(), l, hsn);
    save(false);
  };

  const limits: Record<Market, { title: number }> = {
    amazon: { title: 200 },
    flipkart: { title: 150 },
    meesho: { title: 120 },
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-[#090d18]/85 backdrop-blur-md flex items-center justify-center z-[2100] p-3 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mapping Agent"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#0f1420] border border-[#c9a84c]/35 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto relative shadow-2xl"
      >
        <div className="sticky top-0 bg-[#0f1420] border-b border-white/6 px-5 sm:px-7 py-4 flex items-start justify-between gap-3 z-10">
          <div className="min-w-0">
            <div className="font-mono-code text-[0.62rem] text-[#c9a84c] uppercase tracking-widest">
              🗺 Mapping Agent · {step === 'details' ? 'Step 1 of 2 — Product details' : 'Step 2 of 2 — Review & export'}
            </div>
            <div className="font-serif-display text-xl font-bold truncate">
              {product.emoji} {product.name}
            </div>
            <div className="font-mono-code text-[0.65rem] text-[#7a7d8a]">
              SKU {product.sku} · ₹{product.price.toLocaleString('en-IN')} · {product.stock} in stock
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Mapping Agent"
            onClick={onClose}
            className="w-8 h-8 shrink-0 rounded-full bg-[#161d2e] border border-white/8 text-[#7a7d8a] hover:text-[#c9a84c] flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="px-5 sm:px-7 py-5 space-y-4">
          {step === 'details' && (
            <>
              <p className="text-xs text-[#a8aab8] leading-relaxed">
                Tell the agent about the product. It writes a separate listing for each marketplace, using only
                what you enter here.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Brand</label>
                  <input
                    className={inputCls}
                    value={details.brand}
                    onChange={(e) => setDetails({ ...details, brand: e.target.value })}
                    placeholder="Your own brand, or Generic"
                  />
                  {isWellKnownBrand(details.brand) ? (
                    <div className="text-[0.65rem] text-[#f56565] mt-1 leading-snug">
                      ⚠ "{details.brand}" is another company's brand. Listing it without their permission can get
                      your seller account suspended. Use your own brand name, or "Generic".
                    </div>
                  ) : (
                    <div className="text-[0.65rem] text-[#7a7d8a] mt-1">Only a brand you own or are authorised to sell.</div>
                  )}
                </div>
                <div>
                  <label className={labelCls}>Colour</label>
                  <input
                    className={inputCls}
                    value={details.color}
                    onChange={(e) => setDetails({ ...details, color: e.target.value })}
                    placeholder="e.g. Maroon"
                  />
                </div>
                <div>
                  <label className={labelCls}>Fabric / material</label>
                  <input
                    className={inputCls}
                    value={details.material}
                    onChange={(e) => setDetails({ ...details, material: e.target.value })}
                    placeholder="e.g. Pure cotton"
                  />
                  {isVagueMaterial(details.material) && (
                    <div className="text-[0.65rem] text-[#f6a623] mt-1 leading-snug">
                      Put the real fabric here, like Rayon or Cotton Blend. "{details.material.trim()}" is too vague, so
                      the AI will leave it out.
                    </div>
                  )}
                </div>
                <div>
                  <label className={labelCls}>Sizes (comma separated)</label>
                  <input
                    className={inputCls}
                    value={sizesText}
                    onChange={(e) => setSizesText(e.target.value)}
                    placeholder="e.g. S, M, L, XL  (leave empty for free size)"
                  />
                </div>
                <div>
                  <label className={labelCls}>For</label>
                  <select
                    className={inputCls}
                    value={details.gender ?? ''}
                    onChange={(e) => setDetails({ ...details, gender: e.target.value })}
                  >
                    <option value="">Select…</option>
                    <option>Women</option>
                    <option>Men</option>
                    <option>Girls</option>
                    <option>Boys</option>
                    <option>Unisex</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Fabric type</label>
                  <select
                    className={inputCls}
                    value={details.construction ?? ''}
                    onChange={(e) => setDetails({ ...details, construction: e.target.value })}
                  >
                    <option value="">Not sure</option>
                    <option value="Woven">Woven (most cotton, silk, rayon kurtas &amp; sarees)</option>
                    <option value="Knitted">Knitted (stretchy, like T-shirt fabric)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>MRP (₹, optional)</label>
                  <input
                    type="number"
                    min={0}
                    className={`${inputCls} font-mono-code`}
                    value={details.mrp ?? ''}
                    onChange={(e) =>
                      setDetails({ ...details, mrp: e.target.value ? Number(e.target.value) : undefined })
                    }
                    placeholder={String(product.price)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Marketplaces</label>
                  <div className="flex gap-1.5">
                    {MARKETS.map((m) => {
                      const on = markets.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setMarkets((prev) => (on ? prev.filter((x) => x !== m.id) : [...prev, m.id]))
                          }
                          className={`flex-1 py-2 rounded-lg text-[0.7rem] font-semibold border cursor-pointer ${
                            on ? 'text-[#e8e6e0]' : 'bg-[#161d2e] border-white/8 text-[#7a7d8a]'
                          }`}
                          style={on ? { borderColor: m.color, backgroundColor: `${m.color}22` } : undefined}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div>
                <label className={labelCls}>Describe the product</label>
                <textarea
                  rows={4}
                  className={`${inputCls} resize-y`}
                  value={details.description}
                  onChange={(e) => setDetails({ ...details, description: e.target.value })}
                  placeholder="What it is, work/print, fit, occasion, what's included, wash care… The more facts, the better the listings."
                />
              </div>
              <div>
                <label className={labelCls}>Photos</label>
                <PhotoUploader
                  photos={parsePhotoLinks(imagesText)}
                  onAdd={(urls) => setPhotos((cur) => [...cur, ...urls])}
                  onReplace={(urls) => setPhotos(() => urls)}
                  onBusyChange={setUploading}
                />
                <label className={`${labelCls} mt-2`}>
                  {isPhotoUploadConfigured ? 'Or paste image links' : 'Image links'} (one per line, up to {MAX_PHOTOS})
                </label>
                <textarea
                  rows={2}
                  className={`${inputCls} resize-y font-mono-code`}
                  value={imagesText}
                  onChange={(e) => setImagesText(e.target.value)}
                  placeholder="https://…/front.jpg"
                />
                <div className="text-[0.65rem] text-[#7a7d8a] mt-1">
                  These links go into every file you download. The first photo is the main one, so use a clear
                  shot on a plain white background.
                </div>
              </div>

              {error && <div className="text-xs text-[#f56565]">{error}</div>}

              <div className="flex flex-wrap gap-2 justify-end pt-1">
                {listings && (
                  <button
                    type="button"
                    onClick={() => setStep('review')}
                    className="px-4 py-2 rounded-lg text-xs text-[#a8aab8] bg-[#161d2e] border border-white/8 cursor-pointer"
                  >
                    Back to listings
                  </button>
                )}
                <button
                  type="button"
                  disabled={loading || uploading}
                  onClick={generate}
                  className="px-5 py-2 rounded-lg text-xs font-bold text-[#090d18] bg-[#c9a84c] hover:bg-[#e8c97a] disabled:opacity-60 border-none cursor-pointer"
                >
                  {loading ? '✨ Writing listings… (up to 20s)' : listings ? '✨ Rewrite listings' : '✨ Write listings'}
                </button>
              </div>
            </>
          )}

          {step === 'review' && listings && (
            <>
              <div className="flex gap-1.5 border-b border-white/6">
                {MARKETS.filter((m) => listings[m.id]).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTab(m.id)}
                    className={`px-4 py-2 text-xs font-semibold border-b-2 -mb-px bg-transparent cursor-pointer ${
                      tab === m.id ? 'text-[#e8e6e0]' : 'border-transparent text-[#7a7d8a]'
                    }`}
                    style={tab === m.id ? { borderBottomColor: m.color } : undefined}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div>
                <div className="flex justify-between">
                  <label className={labelCls}>Title</label>
                  <span
                    className={`text-[0.65rem] font-mono-code ${
                      current.title.length > limits[tab].title ? 'text-[#f56565]' : 'text-[#7a7d8a]'
                    }`}
                  >
                    {current.title.length}/{limits[tab].title}
                  </span>
                </div>
                <textarea
                  rows={2}
                  className={`${inputCls} resize-y`}
                  value={current.title}
                  onChange={(e) => updateCurrent({ title: e.target.value })}
                />
              </div>

              <div>
                <label className={labelCls}>{tab === 'amazon' ? 'Bullet points' : 'Key features'} (one per line)</label>
                <textarea
                  rows={tab === 'amazon' ? 6 : 4}
                  className={`${inputCls} resize-y`}
                  value={current.bullets.join('\n')}
                  onChange={(e) => updateCurrent({ bullets: e.target.value.split('\n') })}
                />
              </div>

              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={5}
                  className={`${inputCls} resize-y`}
                  value={current.description}
                  onChange={(e) => updateCurrent({ description: e.target.value })}
                />
              </div>

              <div>
                <label className={labelCls}>Search keywords (comma separated)</label>
                <input
                  className={inputCls}
                  value={current.keywords.join(', ')}
                  onChange={(e) =>
                    updateCurrent({
                      keywords: e.target.value.split(',').map((k) => k.trimStart()),
                    })
                  }
                />
              </div>

              <div className="p-3 rounded-lg bg-[#f6a623]/8 border border-[#f6a623]/30">
                <div className="flex items-center gap-2">
                  <label className="text-[0.7rem] text-[#f6a623] font-semibold whitespace-nowrap">
                    HSN code (AI suggestion{listings.hsnConfidence ? `, ${listings.hsnConfidence} confidence` : ''})
                  </label>
                  <input
                    className={`${inputCls} font-mono-code max-w-[140px]`}
                    value={hsn}
                    onChange={(e) => setHsn(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))}
                  />
                </div>
                <div className="text-[0.65rem] text-[#a8aab8] mt-1.5 leading-relaxed">
                  {listings.hsnNote ? `${listings.hsnNote} ` : ''}
                  Please confirm the HSN code and GST rate with your CA or the GST portal before listing.
                </div>
              </div>

              {parsePhotoLinks(imagesText).length === 0 && (
                <div className="text-xs text-[#f6a623]">
                  No photos yet. Marketplaces won't accept the listing without them. Go to Edit details to add some.
                </div>
              )}

              <div className="text-[0.65rem] text-[#7a7d8a] leading-relaxed">
                The download has one row per size, with each marketplace's common listing fields. Copy the rows
                into the category template you download from your seller portal (Seller Central, Flipkart Seller
                Hub or Meesho Supplier Panel), then upload it there.
              </div>

              <div className="flex flex-wrap gap-2 justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="px-4 py-2 rounded-lg text-xs text-[#a8aab8] bg-[#161d2e] border border-white/8 cursor-pointer"
                >
                  ← Edit details
                </button>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportCurrent}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-[#e8e6e0] bg-[#161d2e] border border-[#c9a84c]/40 hover:bg-[#c9a84c]/10 cursor-pointer"
                  >
                    ⬇ Download {MARKETS.find((m) => m.id === tab)?.label} file
                  </button>
                  <button
                    type="button"
                    onClick={() => save(true)}
                    className="px-5 py-2 rounded-lg text-xs font-bold text-[#090d18] bg-[#c9a84c] hover:bg-[#e8c97a] border-none cursor-pointer"
                  >
                    Save listings
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
