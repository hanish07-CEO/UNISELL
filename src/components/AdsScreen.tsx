import React, { useState } from 'react';
import type { CampaignItem } from '../types';
import { AD_PLATFORMS, adResult, adTotals } from '../lib/ads';
import { dayKey, formatDay, formatRupees } from '../lib/orders';
import { readAmount, signedRupees } from '../lib/profit';

interface Props {
  ads: CampaignItem[];
  /** Usual profit margin before ads, in percent. Null until costs and fees are filled in. */
  margin: number | null;
  readOnly: boolean;
  onSave: (ad: CampaignItem) => void;
  onDelete: (id: string) => void;
  onOpenProfit: () => void;
  onUseOwnStore: () => void;
}

const cardCls = 'bg-[#0f1420] border border-white/6 rounded-xl p-5';
const inputCls =
  'w-full bg-[#161d2e] border border-white/10 focus:border-[#c9a84c] rounded-lg px-3 py-2 text-xs text-[#e8e6e0] outline-none';
const labelCls = 'block text-[0.7rem] text-[#a8aab8] mb-1';
const primaryCls =
  'bg-[#c9a84c] hover:bg-[#e8c97a] text-[#090d18] border-none rounded-lg px-4 py-2 text-xs font-bold cursor-pointer';

const AdForm: React.FC<{ ad: CampaignItem | null; onSave: Props['onSave']; onDone: () => void }> = ({
  ad,
  onSave,
  onDone,
}) => {
  const [name, setName] = useState(ad?.name ?? '');
  const [platform, setPlatform] = useState<CampaignItem['platform']>(ad?.platform ?? 'Amazon');
  const [date, setDate] = useState(ad?.date ?? dayKey(new Date()));
  const [spend, setSpend] = useState(ad ? String(ad.spend) : '');
  const [sales, setSales] = useState(ad?.sales === undefined ? '' : String(ad.sales));
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const spent = readAmount(spend);
    const sold = readAmount(sales);
    if (!name.trim()) return setError('Give the ad a name.');
    if (!spent) return setError('Enter how much you spent, in rupees.');
    if (sold === null) return setError('Check the sales amount, or leave it blank for now.');
    if (!date || date > dayKey(new Date())) return setError("The start date can't be in the future.");
    onSave({
      id: ad?.id ?? `ad-${Date.now()}`,
      name: name.trim().slice(0, 80),
      platform,
      date,
      spend: spent,
      ...(sold === undefined ? {} : { sales: sold }),
    });
    onDone();
  };

  return (
    <form onSubmit={submit} className="bg-[#0f1420] border border-[#c9a84c]/30 rounded-xl p-5 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label htmlFor="ad-name" className={labelCls}>Ad name</label>
          <input id="ad-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="ad-platform" className={labelCls}>Where it ran</label>
          <select
            id="ad-platform"
            className={inputCls}
            value={platform}
            onChange={(e) => setPlatform(e.target.value as CampaignItem['platform'])}
          >
            {AD_PLATFORMS.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ad-date" className={labelCls}>Start date</label>
          <input
            id="ad-date"
            type="date"
            className={inputCls}
            max={dayKey(new Date())}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="ad-spend" className={labelCls}>Spent so far (₹)</label>
          <input
            id="ad-spend"
            inputMode="decimal"
            className={inputCls}
            value={spend}
            onChange={(e) => setSpend(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="ad-sales" className={labelCls}>Sales from this ad (₹)</label>
          <input
            id="ad-sales"
            inputMode="decimal"
            className={inputCls}
            value={sales}
            onChange={(e) => setSales(e.target.value)}
          />
        </div>
      </div>
      <p className="text-xs text-[#a8aab8] m-0">
        You&apos;ll find both numbers in your ad account. Leave sales blank if you don&apos;t know yet.
      </p>
      {error && <div role="alert" className="text-xs text-[#f56565]">{error}</div>}
      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onDone}
          className="px-4 py-2 rounded-lg text-xs text-[#a8aab8] bg-[#161d2e] border border-white/8 cursor-pointer"
        >
          Cancel
        </button>
        <button type="submit" className={primaryCls}>{ad ? 'Save changes' : 'Save ad'}</button>
      </div>
    </form>
  );
};

export const AdsScreen: React.FC<Props> = ({
  ads,
  margin,
  readOnly,
  onSave,
  onDelete,
  onOpenProfit,
  onUseOwnStore,
}) => {
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const totals = adTotals(ads);
  const sorted = [...ads].sort((a, b) => b.date.localeCompare(a.date));
  const results = ads.map((a) => adResult(a, margin)).filter((r): r is number => r !== null);
  const waiting = ads.filter((a) => a.sales === undefined).length;
  const net = results.length ? results.reduce((t, r) => t + r, 0) : null;
  const kpis = [
    { label: 'Spent on ads', value: formatRupees(totals.spend), cls: 'text-[#c9a84c]' },
    { label: 'Sales from ads', value: formatRupees(totals.sales), cls: 'text-[#c9a84c]' },
    {
      label: 'Sales for every ₹1 spent',
      value: totals.perRupee === null ? '—' : `₹${totals.perRupee.toFixed(1)}`,
      cls: 'text-[#c9a84c]',
    },
    {
      label: 'Left after costs and ads',
      value: net === null ? '—' : signedRupees(net),
      cls: net === null ? 'text-[#c9a84c]' : net < 0 ? 'text-[#f56565]' : 'text-[#3ecf8e]',
    },
  ];

  return (
    <div className="unisell-fade-up space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#a8aab8] m-0">
          {readOnly
            ? 'These are sample ads. Switch to your own store to track real ones.'
            : "Keep track of ads you run yourself. UNISELL doesn't run or change ads."}
        </p>
        {editing === null && (
          <button type="button" className={primaryCls} onClick={() => (readOnly ? onUseOwnStore() : setEditing('new'))}>
            {readOnly ? 'Use my own store' : '+ Add ad'}
          </button>
        )}
      </div>

      {editing !== null && !readOnly && (
        <AdForm
          key={editing}
          ad={ads.find((a) => a.id === editing) ?? null}
          onSave={onSave}
          onDone={() => setEditing(null)}
        />
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className={cardCls}>
            <div className="text-xs text-[#a8aab8]">{k.label}</div>
            <div className={`text-2xl sm:text-3xl font-bold font-mono-code mt-1.5 ${k.cls}`}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="text-xs text-[#a8aab8]">
        {margin !== null ? (
          `"Left" is an estimate. It takes your usual ${margin}% margin on the ad's sales, then subtracts what the ad cost.${
            waiting ? ` ${waiting} ad${waiting === 1 ? ' has' : 's have'} no sales filled in, so ${waiting === 1 ? "it isn't" : "they aren't"} counted.` : ''
          }`
        ) : (
          <>
            To see if an ad really made money, fill in your costs and add some orders first.{' '}
            <button
              type="button"
              onClick={onOpenProfit}
              className="bg-transparent border-none p-0 text-[#c9a84c] underline cursor-pointer text-xs"
            >
              Go to Profit
            </button>
          </>
        )}
      </div>

      <div className={`${cardCls} overflow-x-auto`}>
        {sorted.length === 0 ? (
          <div className="text-center text-xs text-[#a8aab8] py-10">
            No ads yet. Add one to see whether it paid for itself.
          </div>
        ) : (
          <table className="w-full min-w-[640px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/6 text-[#a8aab8] text-left">
                <th className="py-2.5 px-2 font-normal">Ad</th>
                <th className="py-2.5 px-2 font-normal">Started</th>
                <th className="py-2.5 px-2 font-normal">Ran on</th>
                <th className="py-2.5 px-2 font-normal text-right">Spent</th>
                <th className="py-2.5 px-2 font-normal text-right">Sales</th>
                <th className="py-2.5 px-2 font-normal text-right">Left</th>
                {!readOnly && <th className="py-2.5 px-2" aria-label="Actions" />}
              </tr>
            </thead>
            <tbody>
              {sorted.map((a) => {
                const left = adResult(a, margin);
                return (
                  <tr key={a.id} className="border-b border-white/[0.03]">
                    <td className="py-3 px-2">{a.name}</td>
                    <td className="py-3 px-2 text-[#a8aab8] whitespace-nowrap">{formatDay(a.date)}</td>
                    <td
                      className="py-3 px-2 font-medium"
                      style={{ color: AD_PLATFORMS.find((p) => p.name === a.platform)?.color }}
                    >
                      {a.platform}
                    </td>
                    <td className="py-3 px-2 text-right font-mono-code">{signedRupees(a.spend)}</td>
                    <td className="py-3 px-2 text-right font-mono-code">
                      {a.sales === undefined ? '—' : signedRupees(a.sales)}
                    </td>
                    <td
                      className={`py-3 px-2 text-right font-mono-code ${
                        left === null ? 'text-[#a8aab8]' : left < 0 ? 'text-[#f56565]' : 'text-[#3ecf8e]'
                      }`}
                    >
                      {left === null ? '—' : signedRupees(left)}
                    </td>
                    {!readOnly && (
                      <td className="py-3 px-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-label={`Edit ad ${a.name}`}
                          onClick={() => setEditing(a.id)}
                          className="bg-transparent border-none p-1 mr-2 text-[#c9a84c] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`${confirmId === a.id ? 'Confirm deleting' : 'Delete'} ad ${a.name}`}
                          onClick={() => {
                            if (confirmId !== a.id) return setConfirmId(a.id);
                            setConfirmId(null);
                            setEditing(null);
                            onDelete(a.id);
                          }}
                          onBlur={() => setConfirmId(null)}
                          className={`bg-transparent border-none p-1 cursor-pointer ${
                            confirmId === a.id ? 'text-[#f56565] font-semibold' : 'text-[#a8aab8]'
                          }`}
                        >
                          {confirmId === a.id ? 'Tap again to delete' : 'Delete'}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
