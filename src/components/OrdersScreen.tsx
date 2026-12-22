import React, { useState } from 'react';
import type { OrderItem, OrderPlatform, OrderStatus, ProductItem } from '../types';
import type { ImportPlan } from '../lib/orderImport';
import { ImportOrders } from './ImportOrders';
import { signedRupees } from '../lib/profit';
import { dayKey, formatDay, ORDER_PLATFORMS, ORDER_STATUSES } from '../lib/orders';

interface Props {
  /** The orders to show, after search. */
  orders: OrderItem[];
  allOrders: OrderItem[];
  products: ProductItem[];
  readOnly: boolean;
  /** Each returns an error message, or '' when it worked. */
  onAdd: (order: OrderItem) => string;
  onImport: (plan: ImportPlan) => void;
  onStatusChange: (id: string, status: OrderStatus) => string;
  onDelete: (ids: string[]) => void;
  /** Null when the order is cancelled or a cost is missing. */
  profitOf: (order: OrderItem) => number | null;
  onAddProduct: () => void;
  onUseOwnStore: () => void;
}

const inputCls =
  'w-full bg-[#161d2e] border border-white/10 focus:border-[#c9a84c] rounded-lg px-3 py-2 text-xs text-[#e8e6e0] outline-none';
const labelCls = 'block text-[0.7rem] text-[#a8aab8] mb-1';
const PLATFORM_FOR_CODE: Record<string, OrderPlatform> = { A: 'Amazon', F: 'Flipkart', M: 'Meesho', O: 'ONDC' };
const STATUS_COLOR: Record<OrderStatus, string> = {
  Pending: '#4f8ef7',
  'In Transit': '#f6a623',
  Delivered: '#3ecf8e',
  Returned: '#f56565',
  Cancelled: '#a8aab8',
};

const AddOrderForm: React.FC<{
  products: ProductItem[];
  onAdd: Props['onAdd'];
  onDone: () => void;
}> = ({ products, onAdd, onDone }) => {
  const first = products[0];
  const [productId, setProductId] = useState(first.id);
  const [platform, setPlatform] = useState<OrderPlatform>(PLATFORM_FOR_CODE[first.platforms[0]] || 'Amazon');
  const [orderId, setOrderId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [amount, setAmount] = useState(String(first.price));
  const [amountEdited, setAmountEdited] = useState(false);
  const [status, setStatus] = useState<OrderStatus>('Pending');
  const [date, setDate] = useState(dayKey(new Date()));
  const [takesStock, setTakesStock] = useState(true);
  const [error, setError] = useState('');

  const refreshAmount = (id: string, qty: string) => {
    const p = products.find((x) => x.id === id);
    if (p && !amountEdited) setAmount(String(p.price * (parseInt(qty, 10) || 0)));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === productId);
    const qty = Number(quantity);
    const total = Number(amount);
    if (!product) return setError('Pick a product.');
    if (!Number.isInteger(qty) || qty < 1) return setError('Quantity should be 1 or more.');
    if (!amount.trim() || !Number.isFinite(total) || total < 0) return setError('Enter the order total in rupees.');
    if (!date || date > dayKey(new Date())) return setError("The order date can't be in the future.");
    const problem = onAdd({
      id: orderId.trim() || `UNI-${Date.now().toString(36).toUpperCase()}`,
      productName: product.name,
      productId: product.id,
      category: product.category,
      platform,
      quantity: qty,
      amount: total,
      status,
      date,
      takesStock,
    });
    if (problem) return setError(problem);
    onDone();
  };

  return (
    <form onSubmit={submit} className="bg-[#0f1420] border border-[#c9a84c]/30 rounded-xl p-5 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="sm:col-span-2">
          <label htmlFor="ord-product" className={labelCls}>Product</label>
          <select
            id="ord-product"
            className={inputCls}
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value);
              refreshAmount(e.target.value, quantity);
            }}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.stock} in stock)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ord-platform" className={labelCls}>Sold on</label>
          <select
            id="ord-platform"
            className={inputCls}
            value={platform}
            onChange={(e) => setPlatform(e.target.value as OrderPlatform)}
          >
            {ORDER_PLATFORMS.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ord-date" className={labelCls}>Order date</label>
          <input
            id="ord-date"
            type="date"
            className={inputCls}
            max={dayKey(new Date())}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="ord-qty" className={labelCls}>Quantity</label>
          <input
            id="ord-qty"
            type="number"
            min={1}
            className={inputCls}
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              refreshAmount(productId, e.target.value);
            }}
          />
        </div>
        <div>
          <label htmlFor="ord-amount" className={labelCls}>Order total (₹)</label>
          <input
            id="ord-amount"
            type="number"
            min={0}
            step="any"
            className={inputCls}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setAmountEdited(true);
            }}
          />
        </div>
        <div>
          <label htmlFor="ord-status" className={labelCls}>Status</label>
          <select
            id="ord-status"
            className={inputCls}
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus)}
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ord-id" className={labelCls}>Order ID (optional)</label>
          <input
            id="ord-id"
            className={inputCls}
            maxLength={60}
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs text-[#a8aab8] cursor-pointer">
        <input type="checkbox" checked={takesStock} onChange={(e) => setTakesStock(e.target.checked)} />
        Take these units out of my stock (untick for old orders you've already counted)
      </label>
      {error && <div role="alert" className="text-xs text-[#f56565]">{error}</div>}
      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onDone}
          className="px-4 py-2 rounded-lg text-xs text-[#a8aab8] bg-[#161d2e] border border-white/8 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-5 py-2 rounded-lg text-xs font-bold text-[#090d18] bg-[#c9a84c] hover:bg-[#e8c97a] border-none cursor-pointer"
        >
          Save order
        </button>
      </div>
    </form>
  );
};

const ProfitCell: React.FC<{ value: number | null }> = ({ value }) => (
  <td
    className={`py-3 px-2 text-right font-mono-code ${
      value === null ? 'text-[#a8aab8]' : value < 0 ? 'text-[#f56565]' : 'text-[#3ecf8e]'
    }`}
  >
    {value === null ? '—' : signedRupees(value)}
  </td>
);

export const OrdersScreen: React.FC<Props> = ({
  orders,
  allOrders,
  products,
  readOnly,
  onAdd,
  onImport,
  onStatusChange,
  onDelete,
  profitOf,
  onAddProduct,
  onUseOwnStore,
}) => {
  const [open, setOpen] = useState<'add' | 'import' | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [confirmBulk, setConfirmBulk] = useState(false);
  // Only what's on screen can be deleted, so a search never hides something you're removing.
  const selected = orders.filter((o) => picked.includes(o.id)).map((o) => o.id);
  const allPicked = orders.length > 0 && selected.length === orders.length;
  const pick = (ids: string[]) => {
    setPicked(ids);
    setConfirmBulk(false);
  };

  return (
    <div className="unisell-fade-up space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#a8aab8] m-0">
          {readOnly
            ? 'These are sample orders. Switch to your own store to add real ones.'
            : 'Orders you add here update your revenue, charts and stock.'}
        </p>
        {!open && (
          <div className="flex flex-wrap gap-2">
          {!readOnly && (
            <button
              type="button"
              onClick={() => setOpen('import')}
              className="bg-[#161d2e] border border-[#c9a84c]/35 text-[#c9a84c] rounded-lg px-4 py-2 text-xs font-bold cursor-pointer"
            >
              Import file
            </button>
          )}
          <button
            type="button"
            onClick={() => (readOnly ? onUseOwnStore() : products.length ? setOpen('add') : onAddProduct())}
            className="bg-[#c9a84c] hover:bg-[#e8c97a] text-[#090d18] border-none rounded-lg px-4 py-2 text-xs font-bold cursor-pointer"
          >
            {readOnly ? 'Use my own store' : products.length ? '+ Add order' : 'Add a product first'}
          </button>
          </div>
        )}
      </div>

      {open === 'import' && !readOnly && (
        <ImportOrders orders={allOrders} products={products} onImport={onImport} onDone={() => setOpen(null)} />
      )}
      {open === 'add' && !readOnly && products.length > 0 && (
        <AddOrderForm products={products} onAdd={onAdd} onDone={() => setOpen(null)} />
      )}
      {error && <div role="alert" className="text-xs text-[#f56565]">{error}</div>}
      {!readOnly && selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-[#e8e6e0]">{selected.length} selected</span>
          <button
            type="button"
            onClick={() => {
              if (!confirmBulk) return setConfirmBulk(true);
              onDelete(selected);
              pick([]);
            }}
            className={`rounded-lg px-4 py-2 font-bold cursor-pointer border border-[#f56565]/50 ${
              confirmBulk ? 'bg-[#f56565] text-[#090d18]' : 'bg-transparent text-[#f56565]'
            }`}
          >
            {confirmBulk ? 'Tap again to delete' : `Delete ${selected.length} order${selected.length === 1 ? '' : 's'}`}
          </button>
          <button
            type="button"
            onClick={() => pick([])}
            className="bg-transparent border-none text-[#a8aab8] hover:text-[#e8e6e0] cursor-pointer p-1"
          >
            Clear selection
          </button>
        </div>
      )}

      <div className="bg-[#0f1420] border border-white/6 rounded-xl p-5 overflow-x-auto">
        {orders.length === 0 ? (
          <div className="text-center text-xs text-[#a8aab8] py-10">
            No orders found. Add one or import a report, and your dashboard numbers will start moving.
          </div>
        ) : (
          <table className="w-full min-w-[780px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/6 text-[#a8aab8] text-left">
                {!readOnly && (
                  <th className="py-2.5 px-2 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all orders shown"
                      className="cursor-pointer"
                      checked={allPicked}
                      onChange={() => pick(allPicked ? [] : orders.map((o) => o.id))}
                    />
                  </th>
                )}
                <th className="py-2.5 px-2 font-normal">Order ID</th>
                <th className="py-2.5 px-2 font-normal">Date</th>
                <th className="py-2.5 px-2 font-normal">Product</th>
                <th className="py-2.5 px-2 font-normal">Sold on</th>
                <th className="py-2.5 px-2 font-normal text-right">Qty</th>
                <th className="py-2.5 px-2 font-normal text-right">Total</th>
                {!readOnly && <th className="py-2.5 px-2 font-normal text-right">Profit</th>}
                <th className="py-2.5 px-2 font-normal">Status</th>
                {!readOnly && <th className="py-2.5 px-2" aria-label="Actions" />}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-white/[0.03]">
                  {!readOnly && (
                    <td className="py-3 px-2">
                      <input
                        type="checkbox"
                        aria-label={`Select order ${o.id}`}
                        className="cursor-pointer"
                        checked={picked.includes(o.id)}
                        onChange={() =>
                          pick(picked.includes(o.id) ? picked.filter((x) => x !== o.id) : [...picked, o.id])
                        }
                      />
                    </td>
                  )}
                  <td className="py-3 px-2 font-mono-code text-[#c9a84c]">{o.id}</td>
                  <td className="py-3 px-2 text-[#a8aab8] whitespace-nowrap">{formatDay(o.date)}</td>
                  <td className="py-3 px-2">{o.productName}</td>
                  <td
                    className="py-3 px-2 font-medium"
                    style={{ color: ORDER_PLATFORMS.find((p) => p.name === o.platform)?.color }}
                  >
                    {o.platform}
                  </td>
                  <td className="py-3 px-2 text-right font-mono-code">{o.quantity ?? 1}</td>
                  <td className="py-3 px-2 text-right font-mono-code text-[#c9a84c]">
                    {o.priceEstimated ? '~' : ''}₹{o.amount.toLocaleString('en-IN')}
                  </td>
                  {!readOnly && <ProfitCell value={profitOf(o)} />}
                  <td className="py-3 px-2">
                    {readOnly ? (
                      <span style={{ color: STATUS_COLOR[o.status] }}>{o.status}</span>
                    ) : (
                      <select
                        aria-label={`Status of order ${o.id}`}
                        className="bg-[#161d2e] border border-white/10 rounded-md px-2 py-1 text-xs"
                        style={{ color: STATUS_COLOR[o.status] }}
                        value={o.status}
                        onChange={(e) => setError(onStatusChange(o.id, e.target.value as OrderStatus))}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  {!readOnly && (
                    <td className="py-3 px-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={`${confirmId === o.id ? 'Confirm deleting' : 'Delete'} order ${o.id}`}
                        onClick={() => {
                          if (confirmId !== o.id) return setConfirmId(o.id);
                          setConfirmId(null);
                          onDelete([o.id]);
                        }}
                        onBlur={() => setConfirmId(null)}
                        className={`bg-transparent border-none p-1 cursor-pointer ${
                          confirmId === o.id ? 'text-[#f56565] font-semibold' : 'text-[#a8aab8] hover:text-[#f56565]'
                        }`}
                      >
                        {confirmId === o.id ? 'Tap again to delete' : 'Delete'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
