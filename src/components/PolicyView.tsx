import { RAW_DATA } from '../data/initialData';
import type { DataSource, InventoryItem, SourceFilter } from '../types/inventory';

interface PolicyViewProps {
  sourceFilter: SourceFilter;
  items: InventoryItem[];
}

export default function PolicyView({ sourceFilter, items }: PolicyViewProps) {
  const sources: DataSource[] =
    sourceFilter === 'ALL' ? ['Chimma', 'Mantra'] : [sourceFilter];

  return (
    <div className="space-y-5">
      {sources.map((src) => {
        const policies = RAW_DATA[src].policies;
        return (
          <section
            key={src}
            className="bg-white border border-slate-200 rounded-xl p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  Category Policy · {src}
                </div>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                  นโยบายกลุ่มวัตถุดิบ — {src}
                </h2>
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                {policies.length} กลุ่ม ·{' '}
                {items.filter((i) => i.source === src).length} รายการ
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full min-w-[760px] text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    <th className="px-4 py-3 text-left">กลุ่มวัตถุดิบ</th>
                    <th className="px-4 py-3 text-right">จำนวน SKU</th>
                    <th className="px-4 py-3 text-right">% Safety Stock</th>
                    <th className="px-4 py-3 text-right">% เผื่อเกิน Max (DS)</th>
                    <th className="px-4 py-3 text-right">เกณฑ์ Max Days</th>
                    <th className="px-4 py-3 text-left">เกณฑ์การพิจารณา</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {policies.map((p) => {
                    const skuCount = items.filter(
                      (i) => i.source === src && i.category === p.category,
                    ).length;
                    return (
                      <tr key={p.category} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                          {p.category}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                          {skuCount.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-medium text-orange-700 tabular-nums">
                          {(p.ss_pct * 100).toFixed(0)}%
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-medium text-violet-700 tabular-nums">
                          {(p.ds_pct * 100).toFixed(0)}%
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                          {p.max_days.toLocaleString()} วัน
                        </td>
                        <td className="px-4 py-3 text-slate-600 text-xs leading-relaxed">
                          {p.criteria}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="text-xs font-medium text-slate-500">Calculation Guide</div>
        <h2 className="text-base font-semibold text-slate-900 mt-0.5 mb-3">
          สูตรคำนวณและการแจ้งเตือนอัตโนมัติ
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-xs text-slate-600 leading-relaxed">
          <div className="border-t border-slate-100 pt-3">
            <div className="font-semibold text-slate-900 mb-1">Safety Stock &amp; ROP</div>
            <p>
              ใช้เฉลี่ย/วัน = Demand/ปี ÷ 300 · ROP ใหม่ = (ใช้เฉลี่ย/วัน × Lead Time) +
              Safety Stock โดยคิด % SS ตามนโยบายของแต่ละกลุ่มวัตถุดิบ
            </p>
          </div>
          <div className="border-t border-slate-100 pt-3">
            <div className="font-semibold text-slate-900 mb-1">อยู่ได้อีก (วัน)</div>
            <p>
              คำนวณจากยอดคงเหลือจริง ÷ ค่าเฉลี่ยการใช้ต่อวัน เพื่อคาดการณ์ระยะเวลาสต็อกคงเหลือ
              และปรับสถานะทันทีเมื่อมีการแก้ไขตัวเลข
            </p>
          </div>
          <div className="border-t border-slate-100 pt-3">
            <div className="font-semibold text-slate-900 mb-1">เกณฑ์แจ้งเตือน 6 ระดับ</div>
            <p>
              หมดสต็อก (≤ 0) · ต่ำกว่า SS · ถึงจุด ROP (≤ ROP ใหม่) · สต็อกปกติ ·
              ล้นสต็อก / Dead Stock (≥ เกณฑ์ DS) · ไม่มีแผนใช้ (Demand/ปี = 0 และสต็อก = 0)
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
