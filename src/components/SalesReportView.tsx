import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  KeyRound,
  TrendingUp,
} from 'lucide-react';
import { OrderRecord } from '../types';
import { saveOwnerPassword, verifyOwnerPassword } from '../utils/auth';
import {
  exportDailyReportCsv,
  formatDateKeyLocal,
  formatDateLabelID,
  formatDateTimeID,
  formatRupiah,
} from '../utils/format';

interface SalesReportViewProps {
  orders: OrderRecord[];
  onNotify: (msg: string) => void;
}

type DateRange = 'hari_ini' | '7_hari' | '30_hari' | 'semua';

interface DailyBucket {
  dateKey: string;
  orderCount: number;
  itemsSold: number;
  revenue: number;
  cost: number;
  profit: number;
  marginPct: number;
  orders: OrderRecord[];
}

interface TopProductRow {
  key: string;
  sku: string;
  name: string;
  unit: string;
  qty: number;
  revenue: number;
  profit: number;
}

const RANGE_OPTIONS: { id: DateRange; label: string }[] = [
  { id: 'hari_ini', label: 'Hari Ini' },
  { id: '7_hari', label: '7 Hari' },
  { id: '30_hari', label: '30 Hari' },
  { id: 'semua', label: 'Semua' },
];

export function SalesReportView({ orders, onNotify }: SalesReportViewProps) {
  const [range, setRange] = useState<DateRange>('7_hari');
  const [expandedDate, setExpandedDate] = useState<string | null>(() =>
    formatDateKeyLocal(new Date()),
  );

  // Change password state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const { activeOrders, cancelledCount } = useMemo(() => {
    const now = new Date();
    const todayKey = formatDateKeyLocal(now);

    const startOfDay = (daysBack: number) => {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      dt.setDate(dt.getDate() - daysBack);
      return dt.getTime();
    };

    const minTs =
      range === '7_hari'
        ? startOfDay(6)
        : range === '30_hari'
          ? startOfDay(29)
          : null;

    const inRange = orders.filter((ord) => {
      if (range === 'hari_ini') return formatDateKeyLocal(ord.createdAt) === todayKey;
      if (minTs !== null) {
        const ts = new Date(ord.createdAt).getTime();
        return Number.isFinite(ts) && ts >= minTs;
      }
      return true;
    });

    const active: OrderRecord[] = [];
    let cancelled = 0;
    for (const ord of inRange) {
      if (ord.status === 'Dibatalkan') cancelled += 1;
      else active.push(ord);
    }
    return { activeOrders: active, cancelledCount: cancelled };
  }, [orders, range]);

  const summary = useMemo(() => {
    let revenue = 0;
    let cost = 0;
    let profit = 0;
    let itemsSold = 0;
    for (const ord of activeOrders) {
      const ordCost = Number.isFinite(ord.totalCost)
        ? ord.totalCost
        : ord.items.reduce((s, it) => s + (it.lineCost || 0), 0);
      const ordProfit = Number.isFinite(ord.totalProfit)
        ? ord.totalProfit
        : ord.total - ordCost;
      revenue += ord.total;
      cost += ordCost;
      profit += ordProfit;
      itemsSold += ord.items.reduce((s, it) => s + it.qty, 0);
    }
    const marginPct = revenue > 0 ? (profit / revenue) * 100 : 0;
    return {
      orderCount: activeOrders.length,
      itemsSold,
      revenue,
      cost,
      profit,
      marginPct,
    };
  }, [activeOrders]);

  const dailyRows = useMemo<DailyBucket[]>(() => {
    const map = new Map<string, DailyBucket>();
    for (const ord of activeOrders) {
      const dateKey = formatDateKeyLocal(ord.createdAt);
      if (!dateKey) continue;
      const ordCost = Number.isFinite(ord.totalCost)
        ? ord.totalCost
        : ord.items.reduce((s, it) => s + (it.lineCost || 0), 0);
      const ordProfit = Number.isFinite(ord.totalProfit)
        ? ord.totalProfit
        : ord.total - ordCost;
      const ordQty = ord.items.reduce((s, it) => s + it.qty, 0);

      const existing = map.get(dateKey);
      if (existing) {
        existing.orderCount += 1;
        existing.itemsSold += ordQty;
        existing.revenue += ord.total;
        existing.cost += ordCost;
        existing.profit += ordProfit;
        existing.orders.push(ord);
      } else {
        map.set(dateKey, {
          dateKey,
          orderCount: 1,
          itemsSold: ordQty,
          revenue: ord.total,
          cost: ordCost,
          profit: ordProfit,
          marginPct: 0,
          orders: [ord],
        });
      }
    }

    const list = Array.from(map.values()).map((b) => ({
      ...b,
      marginPct: b.revenue > 0 ? (b.profit / b.revenue) * 100 : 0,
      orders: [...b.orders].sort(
        (a, b2) => new Date(b2.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    }));
    list.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    return list;
  }, [activeOrders]);

  const topProducts = useMemo<TopProductRow[]>(() => {
    const map = new Map<string, TopProductRow>();
    for (const ord of activeOrders) {
      for (const it of ord.items) {
        const key = it.productId || it.sku || it.name;
        const itemCost = Number.isFinite(it.lineCost) ? it.lineCost : (it.costPrice || 0) * it.qty;
        const itemProfit = Number.isFinite(it.lineProfit) ? it.lineProfit : it.lineTotal - itemCost;
        const prev = map.get(key);
        if (prev) {
          prev.qty += it.qty;
          prev.revenue += it.lineTotal;
          prev.profit += itemProfit;
        } else {
          map.set(key, {
            key,
            sku: it.sku,
            name: it.name,
            unit: it.unit,
            qty: it.qty,
            revenue: it.lineTotal,
            profit: itemProfit,
          });
        }
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.profit - a.profit || b.qty - a.qty)
      .slice(0, 5);
  }, [activeOrders]);

  const maxDailyRevenue = useMemo(
    () => Math.max(1, ...dailyRows.map((d) => d.revenue)),
    [dailyRows],
  );

  const handleExportCsv = () => {
    if (dailyRows.length === 0) {
      onNotify('Tidak ada data penjualan pada rentang waktu ini.');
      return;
    }
    exportDailyReportCsv(dailyRows);
    onNotify('Laporan penjualan & keuntungan berhasil diunduh (CSV).');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPw) {
      setPwError('Masukkan password saat ini.');
      return;
    }
    if (newPw.length < 4) {
      setPwError('Password baru minimal 4 karakter.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('Konfirmasi password baru tidak sama.');
      return;
    }

    setSavingPw(true);
    try {
      const ok = await verifyOwnerPassword(currentPw);
      if (!ok) {
        setPwError('Password saat ini tidak sesuai.');
        return;
      }
      await saveOwnerPassword(newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwSuccess('Password pemilik berhasil diperbarui.');
      onNotify('Password pemilik berhasil diperbarui.');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1320px] space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E6EC] pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
            Laporan Penjualan &amp; Keuntungan
          </h1>
          <p className="mt-1 text-sm text-[#526071]">
            Ringkasan omzet harian, modal (HPP), dan keuntungan bersih dari pesanan aktif.
            {cancelledCount > 0 ? ` (${cancelledCount} pesanan dibatalkan tidak dihitung)` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-[#E2E6EC] bg-white p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  range === opt.id
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#526071] hover:text-[#111827]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor CSV
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Omzet Penjualan</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#111827] tabular-nums">
            {formatRupiah(summary.revenue)}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            Dari {summary.orderCount} pesanan aktif
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Modal (HPP)</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#334155] tabular-nums">
            {formatRupiah(summary.cost)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">Berdasarkan harga modal saat transaksi</p>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Keuntungan Bersih</p>
          <p
            className={`mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums ${
              summary.profit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {formatRupiah(summary.profit)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#526071] tabular-nums">
            Margin keuntungan {summary.marginPct.toFixed(1)}%
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">Pesanan &amp; Barang Terjual</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#111827] tabular-nums">
            {summary.orderCount}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {summary.itemsSold} unit barang keluar
          </p>
        </div>
      </div>

      {/* Daily Sales & Profit Breakdown Table */}
      <div className="rounded-xl border border-[#E2E6EC] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              Rincian Penjualan per Hari
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Klik baris tanggal untuk melihat daftar transaksi pada hari tersebut.
            </p>
          </div>
          <TrendingUp className="h-4 w-4 text-[#0F766E]" />
        </div>

        {dailyRows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#334155]">
              Belum ada penjualan pada rentang waktu ini.
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Pilih rentang waktu lebih panjang atau simpan pesanan baru dari keranjang.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#FAFBFD] text-[#64748B]">
                  <th className="px-5 py-3 font-medium">Tanggal</th>
                  <th className="px-4 py-3 text-right font-medium">Pesanan</th>
                  <th className="px-4 py-3 text-right font-medium">Item</th>
                  <th className="px-4 py-3 text-right font-medium">Omzet</th>
                  <th className="px-4 py-3 text-right font-medium">Modal</th>
                  <th className="px-4 py-3 text-right font-medium">Keuntungan</th>
                  <th className="px-5 py-3 text-right font-medium">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFF3] tabular-nums">
                {dailyRows.flatMap((row) => {
                  const isExpanded = expandedDate === row.dateKey;
                  const barWidth = Math.max(4, Math.round((row.revenue / maxDailyRevenue) * 100));
                  const summaryRow = (
                    <tr
                      key={row.dateKey}
                      onClick={() => setExpandedDate(isExpanded ? null : row.dateKey)}
                      className="cursor-pointer transition-colors hover:bg-[#FAFBFD]"
                    >
                      <td className="px-5 py-3.5 font-medium text-[#111827]">
                        <div className="flex items-center gap-2">
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                          )}
                          <div className="flex-1">
                            <span className="block">{formatDateLabelID(row.dateKey)}</span>
                            <span className="mt-1 block h-1 w-full max-w-[140px] overflow-hidden rounded-full bg-[#EEF2F6]">
                              <span
                                className="block h-full rounded-full bg-[#0F766E]"
                                style={{ width: `${barWidth}%` }}
                              />
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-[#334155]">
                        {row.orderCount}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-[#334155]">
                        {row.itemsSold}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#111827]">
                        {formatRupiah(row.revenue)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-[#526071]">
                        {formatRupiah(row.cost)}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono font-semibold ${
                          row.profit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {formatRupiah(row.profit)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-[#475569]">
                        {row.marginPct.toFixed(1)}%
                      </td>
                    </tr>
                  );

                  if (!isExpanded) return [summaryRow];

                  const detailRow = (
                    <tr key={`${row.dateKey}-detail`}>
                      <td colSpan={7} className="border-t border-[#ECEFF3] bg-[#F8FAFC] px-5 py-3.5">
                        <div className="space-y-2.5">
                          {row.orders.map((ord) => {
                            const ordCost = Number.isFinite(ord.totalCost)
                              ? ord.totalCost
                              : ord.items.reduce((s, it) => s + (it.lineCost || 0), 0);
                            const ordProfit = Number.isFinite(ord.totalProfit)
                              ? ord.totalProfit
                              : ord.total - ordCost;
                            return (
                              <div
                                key={ord.id}
                                className="rounded-lg border border-[#E2E6EC] bg-white px-4 py-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <span className="font-mono font-semibold text-[#111827]">
                                      {ord.invoiceNumber}
                                    </span>
                                    <span className="mx-2 text-[#CBD5E1]">·</span>
                                    <span className="font-medium text-[#334155]">
                                      {ord.customerName}
                                    </span>
                                    <span className="mx-2 text-[#CBD5E1]">·</span>
                                    <span className="text-[#64748B]">
                                      {formatDateTimeID(ord.createdAt)} · {ord.paymentMethod}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-4 font-mono text-[11.5px]">
                                    <span className="text-[#526071]">
                                      Omzet: <strong className="text-[#111827]">{formatRupiah(ord.total)}</strong>
                                    </span>
                                    <span className="text-[#526071]">
                                      Modal: {formatRupiah(ordCost)}
                                    </span>
                                    <span
                                      className={`font-semibold ${
                                        ordProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                                      }`}
                                    >
                                      Untung: {formatRupiah(ordProfit)}
                                    </span>
                                  </div>
                                </div>
                                <ul className="mt-2 divide-y divide-[#F1F5F9] text-[11.5px] text-[#475569]">
                                  {ord.items.map((it, idx) => (
                                    <li
                                      key={`${ord.id}-${it.productId}-${idx}`}
                                      className="flex flex-wrap items-center justify-between gap-2 py-1"
                                    >
                                      <span>
                                        {it.name} × <span className="font-mono">{it.qty}</span> {it.unit}
                                      </span>
                                      <span className="font-mono text-[#64748B]">
                                        {formatRupiah(it.lineTotal)}{' '}
                                        <span className="text-[#15803D]">
                                          (+{formatRupiah(it.lineProfit ?? it.lineTotal - (it.lineCost || 0))})
                                        </span>
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );

                  return [summaryRow, detailRow];
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom Grid: Top Products + Owner Password Settings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        {/* Top Selling Products */}
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5">
          <h2 className="text-base font-semibold text-[#111827]">
            Produk Paling Menguntungkan
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            5 barang dengan kontribusi keuntungan tertinggi pada rentang waktu terpilih.
          </p>

          {topProducts.length === 0 ? (
            <p className="mt-6 text-xs text-[#64748B]">Belum ada data barang terjual.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[440px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ECEFF3] text-[#64748B]">
                    <th className="py-2 font-medium">Barang</th>
                    <th className="py-2 text-right font-medium">Terjual</th>
                    <th className="py-2 text-right font-medium">Omzet</th>
                    <th className="py-2 text-right font-medium">Untung</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFF3] tabular-nums">
                  {topProducts.map((tp) => (
                    <tr key={tp.key}>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-[#111827]">{tp.name}</p>
                        <p className="font-mono text-[11px] text-[#64748B]">{tp.sku}</p>
                      </td>
                      <td className="py-2.5 text-right font-mono text-[#334155]">
                        {tp.qty} <span className="font-sans text-[#64748B]">{tp.unit}</span>
                      </td>
                      <td className="py-2.5 text-right font-mono text-[#334155]">
                        {formatRupiah(tp.revenue)}
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold text-[#15803D]">
                        {formatRupiah(tp.profit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Change Owner Password */}
        <form
          onSubmit={handleChangePassword}
          className="flex flex-col justify-between rounded-xl border border-[#E2E6EC] bg-white p-5"
        >
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#0F766E]" />
              <h2 className="text-base font-semibold text-[#111827]">
                Ubah Password Pemilik
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Password ini dipakai untuk menjaga akses menu Kelola Barang, Laporan Keuntungan, dan pengubahan info toko di perangkat ini.
            </p>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#334155]">
                  Password Saat Ini
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#334155]">
                  Password Baru (min. 4 karakter)
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#334155]">
                  Ulangi Password Baru
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>

            {pwError && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
              >
                {pwError}
              </p>
            )}
            {pwSuccess && (
              <p
                role="status"
                className="mt-3 rounded-lg bg-[#F0FDF4] px-3 py-2 text-xs font-medium text-[#15803D]"
              >
                {pwSuccess}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={savingPw}
            className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-60 cursor-pointer"
          >
            {savingPw ? 'Menyimpan...' : 'Simpan Password Baru'}
          </button>
        </form>
      </div>
    </section>
  );
}
