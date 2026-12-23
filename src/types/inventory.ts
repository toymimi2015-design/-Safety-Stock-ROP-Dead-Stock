export type DataSource = 'Chimma' | 'Mantra';
export type SourceFilter = 'ALL' | DataSource;
export type ActiveTab = 'overview' | 'table' | 'policy';

export type InventoryStatus =
  | '1. หมดสต็อก (วิกฤต)'
  | '2. รีบสั่งด่วน (ต่ำกว่า SS)'
  | '3. ถึงจุดสั่งซื้อ (เปิด PO)'
  | '4. สต็อกปกติ'
  | '5. ล้นสต็อก / Dead Stock'
  | 'ไม่มีแผนใช้ (สต็อก 0)';

export interface CategoryPolicy {
  category: string;
  ss_pct: number;
  ds_pct: number;
  max_days: number;
  criteria: string;
}

export interface InventoryItem {
  _uid: string;
  source: DataSource;
  id: string;
  name: string;
  category: string;
  unit: string;
  demand_yr: number;
  avg_daily: number;
  lead_time: number;
  eoq: string;
  ss_pct: number;
  rop_old: number;
  ss: number;
  rop_new: number;
  max_stock: number;
  max_days: number;
  max_days_cap: number;
  actual_stock: number;
  days_left: number;
  order_qty: number;
  overstock: number;
  ds_pct: number;
  ds_threshold: number;
  status: InventoryStatus;
  isCustom?: boolean;
  createdBy?: string;
  updatedByName?: string;
}

export interface DatasetBundle {
  policies: CategoryPolicy[];
  items: Omit<InventoryItem, '_uid'>[];
}

export const STATUS_ORDER: InventoryStatus[] = [
  '1. หมดสต็อก (วิกฤต)',
  '2. รีบสั่งด่วน (ต่ำกว่า SS)',
  '3. ถึงจุดสั่งซื้อ (เปิด PO)',
  '4. สต็อกปกติ',
  '5. ล้นสต็อก / Dead Stock',
];

export const ALL_STATUSES: InventoryStatus[] = [
  ...STATUS_ORDER,
  'ไม่มีแผนใช้ (สต็อก 0)',
];

export const STATUS_COLORS: Record<InventoryStatus, string> = {
  '1. หมดสต็อก (วิกฤต)': '#dc2626',
  '2. รีบสั่งด่วน (ต่ำกว่า SS)': '#ea580c',
  '3. ถึงจุดสั่งซื้อ (เปิด PO)': '#d97706',
  '4. สต็อกปกติ': '#059669',
  '5. ล้นสต็อก / Dead Stock': '#7c3aed',
  'ไม่มีแผนใช้ (สต็อก 0)': '#64748b',
};

export const STATUS_SHORT_LABELS: Record<InventoryStatus, string> = {
  '1. หมดสต็อก (วิกฤต)': 'หมดสต็อก',
  '2. รีบสั่งด่วน (ต่ำกว่า SS)': 'ต่ำกว่า SS',
  '3. ถึงจุดสั่งซื้อ (เปิด PO)': 'ถึงจุด ROP',
  '4. สต็อกปกติ': 'สต็อกปกติ',
  '5. ล้นสต็อก / Dead Stock': 'Dead Stock',
  'ไม่มีแผนใช้ (สต็อก 0)': 'ไม่มีแผนใช้',
};

export const STATUS_TEXT_CLASS: Record<InventoryStatus, string> = {
  '1. หมดสต็อก (วิกฤต)': 'text-red-700',
  '2. รีบสั่งด่วน (ต่ำกว่า SS)': 'text-orange-700',
  '3. ถึงจุดสั่งซื้อ (เปิด PO)': 'text-amber-700',
  '4. สต็อกปกติ': 'text-emerald-700',
  '5. ล้นสต็อก / Dead Stock': 'text-violet-700',
  'ไม่มีแผนใช้ (สต็อก 0)': 'text-slate-600',
};

export const STATUS_SUBTLE_BG_CLASS: Record<InventoryStatus, string> = {
  '1. หมดสต็อก (วิกฤต)': 'bg-red-50',
  '2. รีบสั่งด่วน (ต่ำกว่า SS)': 'bg-orange-50',
  '3. ถึงจุดสั่งซื้อ (เปิด PO)': 'bg-amber-50',
  '4. สต็อกปกติ': 'bg-emerald-50',
  '5. ล้นสต็อก / Dead Stock': 'bg-violet-50',
  'ไม่มีแผนใช้ (สต็อก 0)': 'bg-slate-100',
};
