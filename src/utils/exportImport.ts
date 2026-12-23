import type { DataSource, InventoryItem, SourceFilter } from '../types/inventory';
import { buildNewItem, recomputeItem } from '../data/initialData';

const CSV_HEADERS = [
  'ชุดข้อมูล',
  'RM ID',
  'รายการวัตถุดิบ',
  'กลุ่ม',
  'หน่วย',
  'Demand/ปี',
  'ใช้เฉลี่ย/วัน',
  'Lead time',
  'EOQ',
  'Safety Stock',
  'ROP ใหม่',
  'Max Stock',
  'เกณฑ์ DS',
  'คงเหลือจริง',
  'อยู่ได้อีก (วัน)',
  'ต้องสั่งเพิ่ม',
  'สถานะ',
];

export function exportItemsToCSV(items: InventoryItem[], sourceFilter: SourceFilter): void {
  const lines = [CSV_HEADERS.join(',')];
  items.forEach((r) => {
    const vals = [
      r.source,
      r.id,
      r.name,
      r.category,
      r.unit,
      r.demand_yr,
      r.avg_daily,
      r.lead_time,
      r.eoq,
      r.ss,
      r.rop_new,
      r.max_stock,
      r.ds_threshold,
      r.actual_stock,
      r.days_left,
      r.order_qty,
      r.status,
    ].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`);
    lines.push(vals.join(','));
  });

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Safety_Stock_ROP_${sourceFilter}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
  }
  result.push(current.trim());
  return result;
}

function toNum(value: string | undefined): number | null {
  if (!value) return null;
  const cleaned = value.replace(/,/g, '').trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseCSVToItems(text: string): { items: InventoryItem[]; errors: string[] } {
  const cleaned = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = cleaned.split('\n').filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    return { items: [], errors: ['ไฟล์ CSV ต้องมีอย่างน้อย 1 แถวหัวตารางและ 1 แถวข้อมูล'] };
  }

  const headerRow = parseCSVLine(lines[0]).map((h) => h.toLowerCase());
  const findCol = (keywords: string[]) =>
    headerRow.findIndex((h) => keywords.some((k) => h.includes(k.toLowerCase())));

  const idxSource = findCol(['ชุดข้อมูล', 'source', 'brand']);
  const idxId = findCol(['rm id', 'id', 'รหัส']);
  const idxName = findCol(['รายการวัตถุดิบ', 'name', 'ชื่อ']);
  const idxCat = findCol(['กลุ่ม', 'category']);
  const idxUnit = findCol(['หน่วย', 'unit']);
  const idxDemand = findCol(['demand']);
  const idxAvg = findCol(['ใช้เฉลี่ย', 'avg_daily', 'avg']);
  const idxLT = findCol(['lead time', 'lt']);
  const idxEOQ = findCol(['eoq']);
  const idxSS = findCol(['safety stock', 'ss']);
  const idxROP = findCol(['rop']);
  const idxMax = findCol(['max stock', 'max']);
  const idxDS = findCol(['เกณฑ์ ds', 'ds_threshold', 'dead stock']);
  const idxStock = findCol(['คงเหลือจริง', 'actual_stock', 'stock']);

  if (idxId === -1 || idxName === -1) {
    return {
      items: [],
      errors: ['ไม่พบคอลัมน์ RM ID หรือ รายการวัตถุดิบ ในไฟล์ CSV'],
    };
  }

  const items: InventoryItem[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const rawId = cols[idxId]?.trim();
    const rawName = cols[idxName]?.trim();
    if (!rawId || !rawName) continue;

    const rawSource = idxSource >= 0 ? cols[idxSource]?.trim() : 'Chimma';
    const source: DataSource = rawSource?.toLowerCase().includes('mantra') ? 'Mantra' : 'Chimma';
    const category =
      (idxCat >= 0 && cols[idxCat]?.trim()) ||
      (source === 'Chimma' ? 'วัตถุดิบอาหาร/ผลไม้อบกรอบ' : 'วัตถุดิบสด/หลัก');
    const unit = (idxUnit >= 0 && cols[idxUnit]?.trim()) || 'pcs';
    const demand_yr = toNum(idxDemand >= 0 ? cols[idxDemand] : undefined) ?? 0;
    const avg_daily_raw = toNum(idxAvg >= 0 ? cols[idxAvg] : undefined);
    const lead_time = toNum(idxLT >= 0 ? cols[idxLT] : undefined) ?? 0;
    const eoq = (idxEOQ >= 0 && cols[idxEOQ]?.trim()) || '-';
    const ssOverride = toNum(idxSS >= 0 ? cols[idxSS] : undefined);
    const ropOverride = toNum(idxROP >= 0 ? cols[idxROP] : undefined);
    const maxOverride = toNum(idxMax >= 0 ? cols[idxMax] : undefined);
    const dsOverride = toNum(idxDS >= 0 ? cols[idxDS] : undefined);
    const actual_stock = toNum(idxStock >= 0 ? cols[idxStock] : undefined) ?? 0;

    try {
      const built = buildNewItem({
        source,
        id: rawId,
        name: rawName,
        category,
        unit,
        demand_yr,
        lead_time,
        eoq,
        actual_stock,
        ss_override: ssOverride,
        rop_override: ropOverride,
        max_stock_override: maxOverride,
        ds_threshold_override: dsOverride,
      });
      if (avg_daily_raw != null && avg_daily_raw >= 0) {
        built.avg_daily = avg_daily_raw;
      }
      items.push(recomputeItem(built));
    } catch {
      errors.push(`แถวที่ ${i + 1}: ไม่สามารถอ่านข้อมูลได้`);
    }
  }

  return { items, errors };
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadSnapshotHtml(items: InventoryItem[], sourceFilter: SourceFilter): void {
  const rowsHtml = items
    .map(
      (it) => `
      <tr>
        <td>${escapeHtml(it.source)}</td>
        <td><strong>${escapeHtml(it.id)}</strong></td>
        <td>${escapeHtml(it.name)}</td>
        <td>${escapeHtml(it.category)}</td>
        <td style="text-align:center">${escapeHtml(it.unit)}</td>
        <td style="text-align:right">${Number(it.demand_yr).toLocaleString()}</td>
        <td style="text-align:right">${Number(it.avg_daily).toLocaleString()}</td>
        <td style="text-align:right">${Number(it.lead_time).toLocaleString()}</td>
        <td style="text-align:right">${escapeHtml(it.eoq)}</td>
        <td style="text-align:right">${Number(it.ss).toLocaleString()}</td>
        <td style="text-align:right">${Number(it.rop_new).toLocaleString()}</td>
        <td style="text-align:right">${Number(it.max_stock).toLocaleString()}</td>
        <td style="text-align:right">${Number(it.ds_threshold).toLocaleString()}</td>
        <td style="text-align:right;font-weight:700">${Number(it.actual_stock).toLocaleString()}</td>
        <td style="text-align:right">${Number(it.days_left).toLocaleString()}</td>
        <td style="text-align:right;font-weight:700">${Number(it.order_qty).toLocaleString()}</td>
        <td>${escapeHtml(it.status)}</td>
      </tr>`,
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <title>Safety Stock, ROP & Dead Stock Snapshot — ${escapeHtml(sourceFilter)}</title>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'IBM Plex Sans Thai', sans-serif; background: #f4f6fa; color: #0f172a; margin: 24px; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    p { font-size: 13px; color: #64748b; margin: 0 0 16px; }
    .wrap { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; min-width: 1280px; }
    th, td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
    th { background: #f8fafc; text-align: left; font-weight: 600; }
  </style>
</head>
<body>
  <h1>รายงาน Safety Stock, ROP & Dead Stock — ${escapeHtml(sourceFilter === 'ALL' ? 'Chimma & Mantra' : sourceFilter)}</h1>
  <p>จำนวนทั้งหมด ${items.length.toLocaleString()} รายการ</p>
  <div class="wrap">
    <table>
      <thead>
        <tr>
          <th>ชุดข้อมูล</th><th>RM ID</th><th>รายการวัตถุดิบ</th><th>กลุ่ม</th><th>หน่วย</th>
          <th style="text-align:right">Demand/ปี</th><th style="text-align:right">ใช้เฉลี่ย/วัน</th><th style="text-align:right">LT (วัน)</th>
          <th style="text-align:right">EOQ</th><th style="text-align:right">Safety Stock</th><th style="text-align:right">ROP ใหม่</th>
          <th style="text-align:right">Max Stock</th><th style="text-align:right">เกณฑ์ DS</th><th style="text-align:right">คงเหลือจริง</th>
          <th style="text-align:right">อยู่ได้อีก (วัน)</th><th style="text-align:right">ต้องสั่งเพิ่ม</th><th>สถานะแจ้งเตือน</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Safety_Stock_ROP_${sourceFilter}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
