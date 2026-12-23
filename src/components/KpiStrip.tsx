import type { InventoryItem, InventoryStatus } from '../types/inventory';
import {
  ALL_STATUSES,
  STATUS_SUBTLE_BG_CLASS,
  STATUS_TEXT_CLASS,
} from '../types/inventory';

interface KpiStripProps {
  items: InventoryItem[];
  activeStatus: 'ALL' | InventoryStatus;
  onSelectStatus: (status: InventoryStatus) => void;
}

export default function KpiStrip({ items, activeStatus, onSelectStatus }: KpiStripProps) {
  const counts: Record<InventoryStatus, number> = {
    '1. หมดสต็อก (วิกฤต)': 0,
    '2. รีบสั่งด่วน (ต่ำกว่า SS)': 0,
    '3. ถึงจุดสั่งซื้อ (เปิด PO)': 0,
    '4. สต็อกปกติ': 0,
    '5. ล้นสต็อก / Dead Stock': 0,
    'ไม่มีแผนใช้ (สต็อก 0)': 0,
  };

  items.forEach((it) => {
    counts[it.status] = (counts[it.status] || 0) + 1;
  });

  const total = items.length || 1;

  return (
    <section
      aria-label="สรุปสถานะสต็อก"
      className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3"
    >
      {ALL_STATUSES.map((statusKey) => {
        const count = counts[statusKey];
        const share = Math.round((count / total) * 100);
        const isActive = activeStatus === statusKey;
        return (
          <button
            key={statusKey}
            type="button"
            onClick={() => onSelectStatus(statusKey)}
            className={`group rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
              isActive
                ? `${STATUS_SUBTLE_BG_CLASS[statusKey]} border-slate-400`
                : 'bg-white border-slate-200 hover:border-slate-300 hover:-translate-y-0.5'
            }`}
          >
            <div
              className={`text-xs font-semibold leading-snug truncate ${STATUS_TEXT_CLASS[statusKey]}`}
              title={statusKey}
            >
              {statusKey}
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {count.toLocaleString()}
              </span>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {share}%
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 group-hover:text-slate-700 transition-colors">
              คลิกเพื่อกรองในตาราง
            </div>
          </button>
        );
      })}
    </section>
  );
}
