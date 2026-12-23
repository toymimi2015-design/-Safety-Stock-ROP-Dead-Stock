import { useMemo, useState } from 'react';
import { ArrowUpDown, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { InventoryItem, InventoryStatus } from '../types/inventory';
import {
  ALL_STATUSES,
  STATUS_SUBTLE_BG_CLASS,
  STATUS_TEXT_CLASS,
} from '../types/inventory';

type SortKey =
  | 'source'
  | 'id'
  | 'name'
  | 'demand_yr'
  | 'avg_daily'
  | 'lead_time'
  | 'ss'
  | 'rop_new'
  | 'max_stock'
  | 'ds_threshold'
  | 'actual_stock'
  | 'days_left'
  | 'order_qty'
  | 'status';

interface InventoryTableProps {
  scopedItems: InventoryItem[];
  search: string;
  onSearchChange: (value: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  statusFilter: 'ALL' | InventoryStatus;
  onStatusFilterChange: (value: 'ALL' | InventoryStatus) => void;
  onUpdateStock: (uid: string, value: number) => void;
  onDeleteItem: (uid: string) => void;
  canDeleteItem?: (item: InventoryItem) => boolean;
  onClearFilters: () => void;
  onOpenAddModal: () => void;
}

function StockCellInput({
  uid,
  value,
  onCommit,
}: {
  uid: string;
  value: number;
  onCommit: (uid: string, nextValue: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const [prevValue, setPrevValue] = useState(value);

  if (prevValue !== value) {
    setPrevValue(value);
    setDraft(String(value));
  }

  const commit = () => {
    const num = Number(draft);
    const sanitized = Number.isFinite(num) && num >= 0 ? num : 0;
    setDraft(String(sanitized));
    if (sanitized !== value) {
      onCommit(uid, sanitized);
    }
  };

  return (
    <input
      type="number"
      step="any"
      min={0}
      aria-label="แก้ไขยอดคงเหลือจริง"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        }
        if (e.key === 'Escape') {
          setDraft(String(value));
          e.currentTarget.blur();
        }
      }}
      className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
    />
  );
}

export default function InventoryTable({
  scopedItems,
  search,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  onUpdateStock,
  onDeleteItem,
  canDeleteItem,
  onClearFilters,
  onOpenAddModal,
}: InventoryTableProps) {
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  const categories = useMemo(
    () => [...new Set(scopedItems.map((i) => i.category).filter(Boolean))],
    [scopedItems],
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = scopedItems.filter((it) => {
      const matchQ =
        !q ||
        it.id.toLowerCase().includes(q) ||
        it.name.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'ALL' || it.category === categoryFilter;
      const matchSt = statusFilter === 'ALL' || it.status === statusFilter;
      return matchQ && matchCat && matchSt;
    });

    if (!sortKey) return list;

    return [...list].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') {
        cmp = va - vb;
      } else {
        cmp = String(va).localeCompare(String(vb), 'th');
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [scopedItems, search, categoryFilter, statusFilter, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      if (sortDir === 'asc') {
        setSortDir('desc');
      } else {
        setSortKey(null);
        setSortDir('asc');
      }
    } else {
      setSortKey(key);
      setSortDir(key === 'order_qty' || key === 'demand_yr' ? 'desc' : 'asc');
    }
  };

  const hasFilters =
    search.trim().length > 0 || categoryFilter !== 'ALL' || statusFilter !== 'ALL';

  const renderSortHeader = (
    key: SortKey,
    label: string,
    align: 'left' | 'right' = 'left',
    extraClass = '',
  ) => (
    <th
      className={`sticky top-0 z-20 border-b border-slate-200 px-3 py-3 text-xs font-semibold text-slate-700 whitespace-nowrap ${
        extraClass || 'bg-slate-50'
      } ${align === 'right' ? 'text-right' : 'text-left'}`}
    >
      <button
        type="button"
        onClick={() => toggleSort(key)}
        className={`inline-flex items-center gap-1 hover:text-slate-900 focus-visible:outline-none focus-visible:underline ${
          align === 'right' ? 'flex-row-reverse' : ''
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown
          className={`h-3 w-3 shrink-0 ${
            sortKey === key ? 'text-blue-600' : 'text-slate-400'
          }`}
          aria-hidden="true"
        />
      </button>
    </th>
  );

  return (
    <section aria-label="ตารางคำนวณและแจ้งเตือนสต็อก" className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ค้นหา RM ID, ชื่อวัตถุดิบ หรือกลุ่ม..."
              className="w-72 max-w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <select
            aria-label="กรองตามกลุ่มวัตถุดิบ"
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          >
            <option value="ALL">ทุกกลุ่มวัตถุดิบ</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="กรองตามสถานะแจ้งเตือน"
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as 'ALL' | InventoryStatus)
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          >
            <option value="ALL">ทุกสถานะ</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              ล้างตัวกรอง
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
          <span>แสดง {filteredItems.length.toLocaleString()}</span>
          <span aria-hidden="true">/</span>
          <span>{scopedItems.length.toLocaleString()} รายการ</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="max-h-[640px] overflow-auto">
          <table className="w-full min-w-[1580px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {renderSortHeader('source', 'ชุดข้อมูล')}
                {renderSortHeader('id', 'RM ID')}
                {renderSortHeader('name', 'รายการวัตถุดิบ')}
                <th className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50 px-3 py-3 text-left text-xs font-semibold text-slate-700 whitespace-nowrap">
                  กลุ่ม
                </th>
                <th className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50 px-3 py-3 text-center text-xs font-semibold text-slate-700 whitespace-nowrap">
                  หน่วย
                </th>
                {renderSortHeader('demand_yr', 'Demand/ปี', 'right')}
                {renderSortHeader('avg_daily', 'ใช้เฉลี่ย/วัน', 'right')}
                {renderSortHeader('lead_time', 'LT (วัน)', 'right')}
                <th className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50 px-3 py-3 text-right text-xs font-semibold text-slate-700 whitespace-nowrap">
                  EOQ
                </th>
                {renderSortHeader('ss', 'Safety Stock', 'right')}
                {renderSortHeader('rop_new', 'ROP ใหม่', 'right')}
                {renderSortHeader('max_stock', 'Max Stock', 'right')}
                {renderSortHeader('ds_threshold', 'เกณฑ์ DS', 'right')}
                {renderSortHeader(
                  'actual_stock',
                  'คงเหลือจริง (แก้ได้)',
                  'right',
                  'bg-blue-50 text-blue-900',
                )}
                {renderSortHeader('days_left', 'อยู่ได้อีก (วัน)', 'right')}
                {renderSortHeader('order_qty', 'ต้องสั่งเพิ่ม', 'right')}
                {renderSortHeader('status', 'สถานะแจ้งเตือน')}
                <th className="sticky top-0 z-20 border-b border-slate-200 bg-slate-50 px-3 py-3 text-center text-xs font-semibold text-slate-700 whitespace-nowrap">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={18} className="px-6 py-16 text-center">
                    <p className="text-sm font-medium text-slate-800">
                      ไม่พบรายการวัตถุดิบที่ตรงกับเงื่อนไขการค้นหา
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      ลองล้างตัวกรอง หรือเพิ่มรายการวัตถุดิบใหม่เข้าสู่ระบบ
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-2">
                      {hasFilters && (
                        <button
                          type="button"
                          onClick={onClearFilters}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          ล้างตัวกรองทั้งหมด
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onOpenAddModal}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
                      >
                        เพิ่มรายการใหม่
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((it) => (
                  <tr
                    key={it._uid}
                    className="group transition-colors hover:bg-slate-50"
                  >
                    <td className="px-3 py-2.5 whitespace-nowrap border-b border-slate-100">
                      <span
                        className={`text-xs font-semibold ${
                          it.source === 'Chimma' ? 'text-blue-700' : 'text-indigo-700'
                        }`}
                      >
                        {it.source}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap border-b border-slate-100">
                      {it.id}
                    </td>
                    <td
                      className="px-3 py-2.5 max-w-[320px] truncate text-slate-800 border-b border-slate-100"
                      title={it.name}
                    >
                      {it.name}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600 whitespace-nowrap border-b border-slate-100">
                      {it.category}
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs text-slate-600 whitespace-nowrap border-b border-slate-100">
                      {it.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {Number(it.demand_yr).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {Number(it.avg_daily).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {Number(it.lead_time).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {it.eoq}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-medium text-orange-700 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {Number(it.ss).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-medium text-amber-700 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {Number(it.rop_new).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {Number(it.max_stock).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-medium text-violet-700 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {Number(it.ds_threshold).toLocaleString()}
                    </td>
                    <td
                      className="bg-blue-50/50 px-3 py-2 text-right whitespace-nowrap border-b border-slate-100 group-hover:bg-blue-50/80"
                      title={
                        it.updatedByName
                          ? `อัปเดตล่าสุดโดย ${it.updatedByName}`
                          : undefined
                      }
                    >
                      <StockCellInput
                        uid={it._uid}
                        value={it.actual_stock}
                        onCommit={onUpdateStock}
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-medium text-slate-800 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {Number(it.days_left).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap border-b border-slate-100">
                      {Number(it.order_qty).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap border-b border-slate-100">
                      <span
                        className={`inline-block rounded-md px-2 py-1 text-xs font-semibold ${STATUS_SUBTLE_BG_CLASS[it.status]} ${STATUS_TEXT_CLASS[it.status]}`}
                      >
                        {it.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap border-b border-slate-100">
                      {canDeleteItem && !canDeleteItem(it) ? (
                        <span className="text-xs text-slate-300" title="ลบได้เฉพาะผู้สร้างรายการหรือผู้ดูแล">
                          —
                        </span>
                      ) : confirmDeleteUid === it._uid ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteItem(it._uid);
                              setConfirmDeleteUid(null);
                            }}
                            className="rounded px-2 py-1 text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                          >
                            ลบ
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteUid(null)}
                            className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUid(it._uid)}
                          title="ลบรายการ"
                          aria-label={`ลบรายการ ${it.id}`}
                          className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
