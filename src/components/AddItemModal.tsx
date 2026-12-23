import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { buildNewItem, RAW_DATA } from '../data/initialData';
import type { DataSource, InventoryItem } from '../types/inventory';
import { STATUS_TEXT_CLASS } from '../types/inventory';

interface AddItemModalProps {
  isOpen: boolean;
  defaultSource: DataSource;
  isSignedIn?: boolean;
  onClose: () => void;
  onAddItem: (item: InventoryItem) => void;
}

export default function AddItemModal({
  isOpen,
  defaultSource,
  isSignedIn = false,
  onClose,
  onAddItem,
}: AddItemModalProps) {
  const [source, setSource] = useState<DataSource>(defaultSource);
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(RAW_DATA[defaultSource].policies[0].category);
  const [unit, setUnit] = useState('kg');
  const [demandYr, setDemandYr] = useState('1200');
  const [leadTime, setLeadTime] = useState('15');
  const [eoq, setEoq] = useState('100');
  const [actualStock, setActualStock] = useState('0');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSource(defaultSource);
      setCategory(RAW_DATA[defaultSource].policies[0].category);
      setError('');
    }
  }, [isOpen, defaultSource]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const categories = RAW_DATA[source].policies.map((p) => p.category);
  const currentPolicy =
    RAW_DATA[source].policies.find((p) => p.category === category) ||
    RAW_DATA[source].policies[0];

  const handleSourceChange = (nextSource: DataSource) => {
    setSource(nextSource);
    const nextCats = RAW_DATA[nextSource].policies.map((p) => p.category);
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0]);
    }
  };

  const previewItem = buildNewItem({
    source,
    id: id || 'RM-NEW',
    name: name || 'ตัวอย่าง',
    category,
    unit,
    demand_yr: Number(demandYr) || 0,
    lead_time: Number(leadTime) || 0,
    eoq,
    actual_stock: Number(actualStock) || 0,
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!id.trim()) {
      setError('กรุณากรอกรหัส RM ID');
      return;
    }
    if (!name.trim()) {
      setError('กรุณากรอกชื่อรายการวัตถุดิบ');
      return;
    }
    const newItem = buildNewItem({
      source,
      id,
      name,
      category,
      unit,
      demand_yr: Number(demandYr) || 0,
      lead_time: Number(leadTime) || 0,
      eoq,
      actual_stock: Number(actualStock) || 0,
    });
    onAddItem(newItem);
    setId('');
    setName('');
    setActualStock('0');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-item-title"
        className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="add-item-title" className="text-base font-semibold text-slate-900">
              เพิ่มรายการวัตถุดิบใหม่
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ระบบจะคำนวณ Safety Stock, ROP, Max Stock และเกณฑ์ Dead Stock จากนโยบายกลุ่มให้อัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ชุดข้อมูล
              </label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                {(['Chimma', 'Mantra'] as DataSource[]).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => handleSourceChange(src)}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      source === src
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {src}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="new-rm-id" className="block text-xs font-medium text-slate-700 mb-1">
                RM ID *
              </label>
              <input
                id="new-rm-id"
                type="text"
                value={id}
                onChange={(e) => {
                  setId(e.target.value);
                  if (error) setError('');
                }}
                placeholder="เช่น RM-NEW01"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="new-rm-name" className="block text-xs font-medium text-slate-700 mb-1">
              ชื่อรายการวัตถุดิบ *
            </label>
            <input
              id="new-rm-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="เช่น ถั่วลิสงอบกรอบ เกรด A"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="new-rm-cat" className="block text-xs font-medium text-slate-700 mb-1">
                กลุ่มวัตถุดิบ
              </label>
              <select
                id="new-rm-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-rm-unit" className="block text-xs font-medium text-slate-700 mb-1">
                หน่วยนับ
              </label>
              <input
                id="new-rm-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="kg, ซอง, ชิ้น"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="new-rm-demand" className="block text-xs font-medium text-slate-700 mb-1">
                Demand/ปี
              </label>
              <input
                id="new-rm-demand"
                type="number"
                min={0}
                step="any"
                value={demandYr}
                onChange={(e) => setDemandYr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label htmlFor="new-rm-lt" className="block text-xs font-medium text-slate-700 mb-1">
                LT (วัน)
              </label>
              <input
                id="new-rm-lt"
                type="number"
                min={0}
                step="any"
                value={leadTime}
                onChange={(e) => setLeadTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label htmlFor="new-rm-eoq" className="block text-xs font-medium text-slate-700 mb-1">
                EOQ
              </label>
              <input
                id="new-rm-eoq"
                type="text"
                value={eoq}
                onChange={(e) => setEoq(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label htmlFor="new-rm-stock" className="block text-xs font-medium text-slate-700 mb-1">
                คงเหลือจริง
              </label>
              <input
                id="new-rm-stock"
                type="number"
                min={0}
                step="any"
                value={actualStock}
                onChange={(e) => setActualStock(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-right font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="text-slate-500 mb-2">
              ตัวอย่างผลการคำนวณอัตโนมัติ (SS {(currentPolicy.ss_pct * 100).toFixed(0)}% · DS{' '}
              {(currentPolicy.ds_pct * 100).toFixed(0)}%)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 font-mono tabular-nums">
              <div>
                <div className="font-sans text-slate-500">ใช้/วัน</div>
                <div className="font-semibold text-slate-900">{previewItem.avg_daily}</div>
              </div>
              <div>
                <div className="font-sans text-slate-500">Safety Stock</div>
                <div className="font-semibold text-orange-700">
                  {previewItem.ss.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="font-sans text-slate-500">ROP ใหม่</div>
                <div className="font-semibold text-amber-700">
                  {previewItem.rop_new.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="font-sans text-slate-500">Max Stock</div>
                <div className="font-semibold text-slate-900">
                  {previewItem.max_stock.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="font-sans text-slate-500">เกณฑ์ DS</div>
                <div className="font-semibold text-violet-700">
                  {previewItem.ds_threshold.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="font-sans text-slate-500">สถานะ</div>
                <div className={`font-sans font-semibold leading-snug ${STATUS_TEXT_CLASS[previewItem.status]}`}>
                  {previewItem.status}
                </div>
              </div>
            </div>
          </div>

          {!isSignedIn && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              คุณยังไม่ได้เข้าสู่ระบบ Google รายการนี้จะถูกเก็บไว้ในเครื่องนี้ก่อน และซิงค์ขึ้นฐานข้อมูลกลางอัตโนมัติเมื่อคุณกดเข้าสู่ระบบ
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              เพิ่มรายการ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
