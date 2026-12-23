import { useMemo } from 'react';
import type { ChartConfiguration } from 'chart.js';
import ChartCanvas from './ChartCanvas';
import type { InventoryItem, InventoryStatus } from '../types/inventory';
import { ALL_STATUSES, STATUS_COLORS, STATUS_SHORT_LABELS } from '../types/inventory';

interface OverviewChartsProps {
  allItems: InventoryItem[];
  scopedItems: InventoryItem[];
  onSelectStatus: (status: InventoryStatus) => void;
}

function buildSourceTopOrderConfig(
  rows: InventoryItem[],
  sourceName: 'Chimma' | 'Mantra',
): ChartConfiguration<'bar'> {
  return {
    type: 'bar',
    data: {
      labels: rows.map((i) => i.id),
      datasets: [
        {
          label: `${sourceName} สั่งเพิ่ม`,
          data: rows.map((i) => i.order_qty || 0),
          backgroundColor: rows.map((i) => STATUS_COLORS[i.status] || '#2563eb'),
          borderRadius: 6,
          maxBarThickness: 44,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => {
              const it = rows[items[0].dataIndex];
              return it ? `${it.id} · ${it.name}` : '';
            },
            label: (ctx) => {
              const it = rows[ctx.dataIndex];
              return `สั่งเพิ่ม: ${Number(ctx.parsed.y).toLocaleString()} ${it?.unit || ''} (${it?.status || ''})`;
            },
          },
        },
        datalabels: {
          anchor: 'end',
          align: 'top',
          offset: 2,
          color: '#0f172a',
          font: { weight: 'bold', size: 10 },
          formatter: (v: number) => (v > 0 ? Number(v).toLocaleString() : '0'),
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 11 } },
        },
        y: {
          beginAtZero: true,
          grid: { color: '#f1f5f9' },
          ticks: { callback: (v) => Number(v).toLocaleString() },
        },
      },
    },
  };
}

export default function OverviewCharts({
  allItems,
  scopedItems,
  onSelectStatus,
}: OverviewChartsProps) {
  const chimmaRows = useMemo(
    () =>
      allItems
        .filter((i) => i.source === 'Chimma')
        .sort((a, b) => (b.order_qty || 0) - (a.order_qty || 0))
        .slice(0, 10),
    [allItems],
  );

  const mantraRows = useMemo(
    () =>
      allItems
        .filter((i) => i.source === 'Mantra')
        .sort((a, b) => (b.order_qty || 0) - (a.order_qty || 0))
        .slice(0, 10),
    [allItems],
  );

  const chimmaConfig = useMemo(
    () => buildSourceTopOrderConfig(chimmaRows, 'Chimma'),
    [chimmaRows],
  );

  const mantraConfig = useMemo(
    () => buildSourceTopOrderConfig(mantraRows, 'Mantra'),
    [mantraRows],
  );

  const statusConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const counts = ALL_STATUSES.map(
      (st) => scopedItems.filter((i) => i.status === st).length,
    );
    return {
      type: 'bar',
      data: {
        labels: ALL_STATUSES.map((s) => STATUS_SHORT_LABELS[s]),
        datasets: [
          {
            label: 'จำนวนรายการ',
            data: counts,
            backgroundColor: ALL_STATUSES.map((s) => STATUS_COLORS[s]),
            borderRadius: 8,
            maxBarThickness: 56,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 22 } },
        onClick: (_, elements) => {
          if (elements.length > 0) {
            onSelectStatus(ALL_STATUSES[elements[0].index]);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${Number(ctx.parsed.y).toLocaleString()} รายการ`,
            },
          },
          datalabels: {
            anchor: 'end',
            align: 'top',
            color: '#0f172a',
            font: { weight: 'bold', size: 12 },
          },
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            grid: { color: '#f1f5f9' },
            ticks: { precision: 0 },
          },
        },
      },
    };
  }, [scopedItems, onSelectStatus]);

  const categories = useMemo(
    () => [...new Set(scopedItems.map((i) => i.category).filter(Boolean))],
    [scopedItems],
  );

  const categoryConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const catCounts = categories.map(
      (c) => scopedItems.filter((i) => i.category === c).length,
    );
    const palette = ['#2563eb', '#0284c7', '#059669', '#7c3aed', '#d97706', '#db2777'];
    return {
      type: 'bar',
      data: {
        labels: categories.map((c) => (c.length > 24 ? `${c.slice(0, 24)}…` : c)),
        datasets: [
          {
            label: 'จำนวนรายการ',
            data: catCounts,
            backgroundColor: categories.map((_, idx) => palette[idx % palette.length]),
            borderRadius: 8,
            maxBarThickness: 56,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 22 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => categories[items[0].dataIndex] || '',
              label: (ctx) => `${Number(ctx.parsed.y).toLocaleString()} SKU`,
            },
          },
          datalabels: {
            anchor: 'end',
            align: 'top',
            color: '#0f172a',
            font: { weight: 'bold', size: 12 },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 11 } } },
          y: {
            beginAtZero: true,
            grid: { color: '#f1f5f9' },
            ticks: { precision: 0 },
          },
        },
      },
    };
  }, [categories, scopedItems]);

  const groupedConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    return {
      type: 'bar',
      data: {
        labels: categories.map((c) => (c.length > 26 ? `${c.slice(0, 26)}…` : c)),
        datasets: ALL_STATUSES.map((st) => ({
          label: STATUS_SHORT_LABELS[st],
          data: categories.map(
            (c) => scopedItems.filter((i) => i.category === c && i.status === st).length,
          ),
          backgroundColor: STATUS_COLORS[st],
          borderRadius: 4,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 12, font: { size: 12 } } },
          tooltip: {
            callbacks: {
              title: (items) => categories[items[0].dataIndex] || '',
            },
          },
          datalabels: { display: false },
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            grid: { color: '#f1f5f9' },
            ticks: { precision: 0 },
          },
        },
      },
    };
  }, [categories, scopedItems]);

  const top10 = useMemo(
    () =>
      [...scopedItems]
        .sort((a, b) => (b.order_qty || 0) - (a.order_qty || 0))
        .slice(0, 10),
    [scopedItems],
  );

  const topOrderConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    return {
      type: 'bar',
      data: {
        labels: top10.map(
          (i) => `${i.id} · ${i.name.length > 18 ? `${i.name.slice(0, 18)}…` : i.name}`,
        ),
        datasets: [
          {
            label: 'แนะนำสั่งเพิ่ม (Order Qty)',
            data: top10.map((i) => i.order_qty || 0),
            backgroundColor: top10.map((i) => STATUS_COLORS[i.status] || '#2563eb'),
            borderRadius: 6,
            maxBarThickness: 52,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 26 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const it = top10[items[0].dataIndex];
                return it ? `${it.id} (${it.source}) · ${it.name}` : '';
              },
              label: (ctx) => {
                const it = top10[ctx.dataIndex];
                return `สั่งเพิ่ม: ${Number(ctx.parsed.y).toLocaleString()} ${it?.unit || ''} (${it?.status || ''})`;
              },
            },
          },
          datalabels: {
            anchor: 'end',
            align: 'top',
            offset: 2,
            color: '#0f172a',
            font: { weight: 'bold', size: 11 },
            formatter: (v: number) => Number(v).toLocaleString(),
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxRotation: 25, minRotation: 0, font: { size: 11 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#f1f5f9' },
            ticks: { callback: (v) => Number(v).toLocaleString() },
          },
        },
      },
    };
  }, [top10]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      <article className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="text-xs font-medium text-slate-500">Chimma · Vertical Bar</div>
        <h2 className="text-base font-semibold text-slate-900 mt-1">
          Chimma — Top Order Qty
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          10 รายการแนะนำสั่งซื้อเพิ่มสูงสุด แยกสีตามสถานะ
        </p>
        <ChartCanvas
          config={chimmaConfig}
          heightClass="h-[320px]"
          ariaLabel="กราฟแท่งแนะนำสั่งซื้อเพิ่มของ Chimma"
        />
      </article>

      <article className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="text-xs font-medium text-slate-500">Mantra · Vertical Bar</div>
        <h2 className="text-base font-semibold text-slate-900 mt-1">
          Mantra — Top Order Qty
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          รายการแนะนำสั่งซื้อเพิ่มสูงสุด แยกสีตามสถานะ
        </p>
        <ChartCanvas
          config={mantraConfig}
          heightClass="h-[320px]"
          ariaLabel="กราฟแท่งแนะนำสั่งซื้อเพิ่มของ Mantra"
        />
      </article>

      <article className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="text-xs font-medium text-slate-500">Status Distribution</div>
        <h2 className="text-base font-semibold text-slate-900 mt-1">
          จำนวนรายการแยกตามสถานะการแจ้งเตือน
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          คลิกที่แท่งกราฟเพื่อกรองรายการในตารางทันที
        </p>
        <ChartCanvas
          config={statusConfig}
          heightClass="h-[300px]"
          ariaLabel="กราฟจำนวนรายการแยกตามสถานะ"
        />
      </article>

      <article className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="text-xs font-medium text-slate-500">Category Breakdown</div>
        <h2 className="text-base font-semibold text-slate-900 mt-1">
          จำนวนรายการแยกตามกลุ่มวัตถุดิบ
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          เปรียบเทียบปริมาณ SKU ในแต่ละกลุ่มวัตถุดิบ
        </p>
        <ChartCanvas
          config={categoryConfig}
          heightClass="h-[300px]"
          ariaLabel="กราฟจำนวนรายการแยกตามกลุ่มวัตถุดิบ"
        />
      </article>

      <article className="bg-white border border-slate-200 rounded-xl p-5 xl:col-span-2">
        <div className="text-xs font-medium text-slate-500">Grouped Status by Category</div>
        <h2 className="text-base font-semibold text-slate-900 mt-1">
          แยกสถานะรายกลุ่มวัตถุดิบ
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          วางแท่งเรียงข้างกันแยกตามสถานะในแต่ละกลุ่ม เพื่อมองเห็นจุดวิกฤตและ Dead Stock
        </p>
        <ChartCanvas
          config={groupedConfig}
          heightClass="h-[340px]"
          ariaLabel="กราฟแยกสถานะรายกลุ่มวัตถุดิบ"
        />
      </article>

      <article className="bg-white border border-slate-200 rounded-xl p-5 xl:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Urgent Action · Top 10</div>
            <h2 className="text-base font-semibold text-slate-900 mt-1">
              รายการที่ต้องสั่งซื้อเร่งด่วน (Top Order Qty)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              เรียงตามจำนวนที่แนะนำให้สั่งซื้อเพิ่มสูงสุด พร้อมตัวเลขกำกับบนแท่ง
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
            {ALL_STATUSES.map((st) => (
              <span key={st} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: STATUS_COLORS[st] }}
                  aria-hidden="true"
                />
                {STATUS_SHORT_LABELS[st]}
              </span>
            ))}
          </div>
        </div>
        <ChartCanvas
          config={topOrderConfig}
          heightClass="h-[380px]"
          ariaLabel="กราฟรายการที่ต้องสั่งซื้อเร่งด่วน"
        />
      </article>
    </div>
  );
}
