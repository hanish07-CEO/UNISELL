import React, { useRef, useState } from 'react';
import type { OrderItem, ProductItem } from '../types';
import { dayKey, formatDay, formatRupees } from '../lib/orders';
import {
  defaultStockFrom,
  parseReport,
  planImport,
  readReportFile,
  type ImportPlan,
  type ParsedReport,
} from '../lib/orderImport';

interface Props {
  orders: OrderItem[];
  products: ProductItem[];
  onImport: (plan: ImportPlan) => void;
  onDone: () => void;
}

const fieldCls =
  'bg-[#161d2e] border border-white/10 focus:border-[#c9a84c] rounded-lg px-3 py-2 text-xs text-[#e8e6e0] outline-none';
const some = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const ImportOrders: React.FC<Props> = ({ orders, products, onImport, onDone }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [report, setReport] = useState<ParsedReport | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});
  // SKUs that needed a product when the file was opened. They stay listed so a pick can be changed.
  const [toLink, setToLink] = useState<ImportPlan['unmatched']>([]);
  const [stockFrom, setStockFrom] = useState(() => defaultStockFrom(orders));
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  const openFile = async (file?: File | null) => {
    if (!file) return;
    setError('');
    setReport(null);
    try {
      const parsed = parseReport(await readReportFile(file));
      if (!parsed.rows.length) {
        throw new Error(
          parsed.skipped.length
            ? `None of the rows could be read. ${parsed.skipped[0]}.`
            : 'This report has no orders in it. Try a longer date range.'
        );
      }
      setLinks({});
      setToLink(planImport(parsed, orders, products, {}, stockFrom).unmatched);
      setReport(parsed);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const plan = report ? planImport(report, orders, products, links, stockFrom) : null;
  const nothingNew = !!plan && !plan.added.length && !plan.updated;

  return (
    <div className="bg-[#0f1420] border border-[#c9a84c]/30 rounded-xl p-5 space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.txt,.tsv,text/csv,text/plain"
        aria-label="Order report file"
        className="hidden"
        onChange={(e) => {
          void openFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {!plan && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void openFile(e.dataTransfer.files?.[0]);
          }}
          className={`w-full border border-dashed rounded-lg px-4 py-8 text-center cursor-pointer bg-[#161d2e] ${
            dragging ? 'border-[#c9a84c]' : 'border-white/15 hover:border-[#c9a84c]/60'
          }`}
        >
          <span className="block text-sm font-semibold text-[#e8e6e0] mb-1">Choose an order report, or drop it here</span>
          <span className="block text-xs text-[#a8aab8]">
            Amazon, Flipkart or Meesho, as a CSV or TXT file. Customer names, phone numbers and addresses aren't saved.
          </span>
        </button>
      )}
      {error && <div role="alert" className="text-xs text-[#f56565]">{error}</div>}

      {report && plan && (
        <>
          <div>
            <div className="text-sm font-semibold text-[#e8e6e0]">{report.platform} report</div>
            <div className="text-xs text-[#a8aab8] mt-1">
              {some(plan.added.length, 'new order')}, {plan.updated} to update, {plan.unchanged} already up to date
            </div>
          </div>

          {toLink.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-[#f6a623]">
                {toLink.length === 1 ? "This SKU doesn't" : "These SKUs don't"} match your products. Pick the right one
                and UniSell will remember it. Orders without a product still count as revenue, but don't change stock.
              </div>
              <div className="max-h-56 overflow-y-auto space-y-2">
                {toLink.map((u) => (
                  <div key={u.sku} className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="flex-1 min-w-0 text-xs">
                      <div className="font-mono-code text-[#c9a84c] break-all">{u.sku}</div>
                      <div className="text-[#a8aab8] truncate">
                        {u.title ? `${u.title}, ` : ''}
                        {some(u.count, 'order')}
                      </div>
                    </div>
                    <select
                      aria-label={`Product for SKU ${u.sku}`}
                      className={`${fieldCls} sm:w-60`}
                      value={links[u.sku.toLowerCase()] ?? ''}
                      onChange={(e) => {
                        const next = { ...links };
                        if (e.target.value) next[u.sku.toLowerCase()] = e.target.value;
                        else delete next[u.sku.toLowerCase()];
                        setLinks(next);
                      }}
                    >
                      <option value="">Leave unmatched</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {plan.added.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/6 text-[#a8aab8] text-left">
                    <th className="py-2 px-2 font-normal">Order ID</th>
                    <th className="py-2 px-2 font-normal">Date</th>
                    <th className="py-2 px-2 font-normal">Product</th>
                    <th className="py-2 px-2 font-normal text-right">Qty</th>
                    <th className="py-2 px-2 font-normal text-right">Total</th>
                    <th className="py-2 px-2 font-normal">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.added.slice(0, 5).map((o) => (
                    <tr key={o.id} className="border-b border-white/[0.03]">
                      <td className="py-2 px-2 font-mono-code text-[#c9a84c]">{o.id}</td>
                      <td className="py-2 px-2 text-[#a8aab8] whitespace-nowrap">{formatDay(o.date)}</td>
                      <td className="py-2 px-2">{o.productName}</td>
                      <td className="py-2 px-2 text-right font-mono-code">{o.quantity}</td>
                      <td className="py-2 px-2 text-right font-mono-code">
                        {o.priceEstimated ? '~' : ''}{formatRupees(o.amount)}
                      </td>
                      <td className="py-2 px-2">{o.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {plan.added.length > 5 && (
                <div className="text-xs text-[#a8aab8] mt-2">and {plan.added.length - 5} more</div>
              )}
            </div>
          )}

          <div>
            <label htmlFor="imp-stock" className="block text-xs text-[#a8aab8] mb-1">
              Lower my stock for new orders placed on or after
            </label>
            <input
              id="imp-stock"
              type="date"
              max={dayKey(new Date())}
              className={fieldCls}
              value={stockFrom}
              onChange={(e) => e.target.value && setStockFrom(e.target.value)}
            />
            <div className="text-[0.7rem] text-[#a8aab8] mt-1">
              Older orders only count towards sales, since your stock number should already include them.
            </div>
          </div>

          {(plan.shortages.length > 0 || plan.noPrice > 0 || report.skipped.length > 0 || report.unknownStatuses.length > 0) && (
            <ul className="list-disc pl-4 space-y-1 text-xs text-[#f6a623] m-0">
              {plan.shortages.map((s) => (
                <li key={s.name}>
                  {s.name}: you've sold {some(s.units, 'unit')} more than your stock shows. It'll go to 0, so please recount.
                </li>
              ))}
              {plan.noPrice > 0 && (
                <li>
                  {some(plan.noPrice, 'order')} had no price in the file. I've used your product price, marked with ~, or ₹0
                  if there's no product.
                </li>
              )}
              {report.unknownStatuses.length > 0 && (
                <li>Unknown status, set to Pending for new orders: {report.unknownStatuses.slice(0, 5).join(', ')}</li>
              )}
              {report.skipped.length > 0 && (
                <li>
                  {some(report.skipped.length, 'row')} skipped. {report.skipped.slice(0, 3).join('. ')}
                </li>
              )}
            </ul>
          )}
          {plan.tooBig && (
            <div role="alert" className="text-xs text-[#f56565]">
              That's more orders than one UniSell store can hold right now. Import a shorter date range.
            </div>
          )}
          {nothingNew && <div className="text-xs text-[#3ecf8e]">Everything in this file is already in UniSell.</div>}
        </>
      )}

      <div className="flex flex-wrap gap-2 justify-end">
        <button
          type="button"
          onClick={onDone}
          className="px-4 py-2 rounded-lg text-xs text-[#a8aab8] bg-[#161d2e] border border-white/8 cursor-pointer"
        >
          {nothingNew ? 'Close' : 'Cancel'}
        </button>
        {plan && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="px-4 py-2 rounded-lg text-xs text-[#a8aab8] bg-[#161d2e] border border-white/8 cursor-pointer"
          >
            Choose another file
          </button>
        )}
        {plan && !nothingNew && (
          <button
            type="button"
            disabled={plan.tooBig}
            onClick={() => {
              onImport(plan);
              onDone();
            }}
            className="px-5 py-2 rounded-lg text-xs font-bold text-[#090d18] bg-[#c9a84c] hover:bg-[#e8c97a] border-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {plan.added.length ? `Import ${some(plan.added.length, 'order')}` : `Update ${some(plan.updated, 'order')}`}
          </button>
        )}
      </div>
    </div>
  );
};
