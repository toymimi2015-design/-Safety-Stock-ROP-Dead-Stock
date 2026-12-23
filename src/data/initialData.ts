import type {
  CategoryPolicy,
  DataSource,
  DatasetBundle,
  InventoryItem,
} from '../types/inventory';

export const RAW_DATA: Record<DataSource, DatasetBundle> = {
  Chimma: {
    policies: [
      {
        category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ',
        ss_pct: 0.25,
        ds_pct: 0.8,
        max_days: 46.0,
        criteria:
          'ผลไม้อบกรอบ ไอศกรีมฟรีซดราย คุกกี้ วาฟเฟิล ช็อกโกแลต (คุมอายุการเก็บและคุณภาพ)',
      },
      {
        category: 'ผงวัตถุดิบ/ส่วนผสมหลัก',
        ss_pct: 0.2,
        ds_pct: 0.3,
        max_days: 30.0,
        criteria: 'ผงกะทิ ผงทุเรียน (ใช้ต่อเนื่อง สั่งเป็นกระสอบ/ล็อต)',
      },
      {
        category: 'บรรจุภัณฑ์ซอง/ถุง/กระปุก/กล่อง',
        ss_pct: 0.3,
        ds_pct: 0.85,
        max_days: 240.0,
        criteria:
          'ซองตั้งติดซิป/ไม่ติดซิป ซองฟอยล์ ถุงแพ็คโปร กระปุก กล่องลูกฟูก (Lead time 25-60 วัน)',
      },
      {
        category: 'สติ๊กเกอร์/กันชื้น/วัสดุสิ้นเปลือง',
        ss_pct: 0.2,
        ds_pct: 0.85,
        max_days: 180.0,
        criteria: 'สติ๊กเกอร์ม้วน/โปรโมชั่น ซิลิกาเจล หมึกพิมพ์ ไม้จิ้มฟัน',
      },
    ],
    items: [
      { source: 'Chimma', id: 'RM-MG', name: 'มะม่วงอบแห้ง Low Sugar', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 6450.0, avg_daily: 21.5, lead_time: 2.0, eoq: '200', ss_pct: 0.25, rop_old: 43.0, ss: 11.0, rop_new: 54.0, max_stock: 211.0, max_days: 46.0, max_days_cap: 989.0, actual_stock: 200.0, days_left: 9.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 380.0, status: '4. สต็อกปกติ' },
      { source: 'Chimma', id: 'RM-CN', name: 'มะพร้าวอบกรอบ', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 1000.0, avg_daily: 3.33, lead_time: 20.0, eoq: '100', ss_pct: 0.25, rop_old: 67.0, ss: 17.0, rop_new: 84.0, max_stock: 117.0, max_days: 46.0, max_days_cap: 154.0, actual_stock: 151.0, days_left: 45.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 211.0, status: '4. สต็อกปกติ' },
      { source: 'Chimma', id: 'RM-MS', name: 'ข้าวเหนียวมะม่วง (เอาแบบต้ม ฆ่าเชื้อ และ อบ)', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 870.0, avg_daily: 2.9, lead_time: 15.0, eoq: '20-50', ss_pct: 0.25, rop_old: 44.0, ss: 11.0, rop_new: 55.0, max_stock: 55.0, max_days: 46.0, max_days_cap: 134.0, actual_stock: 99.0, days_left: 34.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 99.0, status: '4. สต็อกปกติ' },
      { source: 'Chimma', id: 'RM-DS', name: 'ข้าวเหนียวทุเรียน (เอาแบบต้ม ฆ่าเชื้อ และ อบ)', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 860.0, avg_daily: 2.87, lead_time: 15.0, eoq: '20-50', ss_pct: 0.25, rop_old: 43.0, ss: 11.0, rop_new: 54.0, max_stock: 54.0, max_days: 46.0, max_days_cap: 132.0, actual_stock: 81.0, days_left: 28.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 98.0, status: '4. สต็อกปกติ' },
      { source: 'Chimma', id: 'RM-MT', name: 'มังคุด ( แบบลูก )', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 20.0, avg_daily: 0.07, lead_time: 15.0, eoq: '20', ss_pct: 0.25, rop_old: 1.0, ss: 1.0, rop_new: 2.0, max_stock: 21.0, max_days: 46.0, max_days_cap: 4.0, actual_stock: 0.0, days_left: 0.0, order_qty: 20.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 38.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-CM', name: 'คุกกี้มะม่วงเม็ดมะม่วงหิมพานต์', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 520.0, avg_daily: 1.73, lead_time: 15.0, eoq: '20', ss_pct: 0.25, rop_old: 26.0, ss: 7.0, rop_new: 33.0, max_stock: 33.0, max_days: 46.0, max_days_cap: 80.0, actual_stock: 0.0, days_left: 0.0, order_qty: 59.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 60.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-CD', name: 'คุกกี้ทุเรียนเม็ดมะม่วงหิมพานต์', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 520.0, avg_daily: 1.73, lead_time: 15.0, eoq: '20', ss_pct: 0.25, rop_old: 26.0, ss: 7.0, rop_new: 33.0, max_stock: 33.0, max_days: 46.0, max_days_cap: 80.0, actual_stock: 0.0, days_left: 0.0, order_qty: 59.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 60.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-DR', name: 'ทุเรียนหมอนทอง เกรดA', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 3245.0, avg_daily: 10.82, lead_time: 7.0, eoq: '50', ss_pct: 0.25, rop_old: 76.0, ss: 19.0, rop_new: 95.0, max_stock: 95.0, max_days: 46.0, max_days_cap: 498.0, actual_stock: 150.0, days_left: 13.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 171.0, status: '4. สต็อกปกติ' },
      { source: 'Chimma', id: 'RM-DC', name: 'ทุเรียน Cube บล็อคC', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 1.74, avg_daily: 0.01, lead_time: 15.0, eoq: '5', ss_pct: 0.25, rop_old: 1.0, ss: 1.0, rop_new: 2.0, max_stock: 6.0, max_days: 46.0, max_days_cap: 1.0, actual_stock: 0.0, days_left: 0.0, order_qty: 5.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 11.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-IC', name: 'ไอศกรีม มะพร้าว Freeze Dried Ice-Cream Coconut', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 0.53, avg_daily: 0.0, lead_time: 7.0, eoq: '5', ss_pct: 0.25, rop_old: 1.0, ss: 1.0, rop_new: 2.0, max_stock: 6.0, max_days: 46.0, max_days_cap: 1.0, actual_stock: 0.0, days_left: 0.0, order_qty: 5.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 11.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-SCM', name: 'สติ๊กเกอร์วงกลม 5x5 ผงกะทิ', category: 'สติ๊กเกอร์/กันชื้น/วัสดุสิ้นเปลือง', unit: 'ดวง', demand_yr: 280000.0, avg_daily: 933.33, lead_time: 20.0, eoq: '30000', ss_pct: 0.2, rop_old: 18667.0, ss: 3734.0, rop_new: 22401.0, max_stock: 33734.0, max_days: 180.0, max_days_cap: 168000.0, actual_stock: 0.0, days_left: 0.0, order_qty: 41068.0, overstock: 0.0, ds_pct: 0.85, ds_threshold: 62408.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-CNM', name: 'ผงกะทิ [บรรจุกระสอบละ 25 Kg.]', category: 'ผงวัตถุดิบ/ส่วนผสมหลัก', unit: 'kg', demand_yr: 5500.0, avg_daily: 18.33, lead_time: 7.0, eoq: '250', ss_pct: 0.2, rop_old: 129.0, ss: 26.0, rop_new: 155.0, max_stock: 276.0, max_days: 30.0, max_days_cap: 550.0, actual_stock: 0.0, days_left: 0.0, order_qty: 284.0, overstock: 0.0, ds_pct: 0.3, ds_threshold: 359.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-SG2', name: 'Silica gel white 2 g (4000Pos/ลัง)', category: 'สติ๊กเกอร์/กันชื้น/วัสดุสิ้นเปลือง', unit: 'Pos', demand_yr: 260000.0, avg_daily: 866.67, lead_time: 7.0, eoq: '12000', ss_pct: 0.2, rop_old: 6067.0, ss: 1214.0, rop_new: 7281.0, max_stock: 13214.0, max_days: 180.0, max_days_cap: 156000.0, actual_stock: 0.0, days_left: 0.0, order_qty: 13348.0, overstock: 0.0, ds_pct: 0.85, ds_threshold: 24446.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-J2Z', name: 'กระปุก 2 ออนซ์ ฝาปิดในตัว (ลังละ 1000ชิ้น)', category: 'บรรจุภัณฑ์ซอง/ถุง/กระปุก/กล่อง', unit: 'ชิ้น', demand_yr: 333000.0, avg_daily: 1110.0, lead_time: 7.0, eoq: '20000', ss_pct: 0.3, rop_old: 7770.0, ss: 2331.0, rop_new: 10101.0, max_stock: 22331.0, max_days: 240.0, max_days_cap: 266400.0, actual_stock: 0.0, days_left: 0.0, order_qty: 20000.0, overstock: 0.0, ds_pct: 0.85, ds_threshold: 41313.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-INE', name: 'ซองซีนใน 8.5x18 cm.', category: 'บรรจุภัณฑ์ซอง/ถุง/กระปุก/กล่อง', unit: 'ซอง', demand_yr: 240000.0, avg_daily: 800.0, lead_time: 25.0, eoq: '60000', ss_pct: 0.3, rop_old: 20000.0, ss: 6000.0, rop_new: 26000.0, max_stock: 66000.0, max_days: 240.0, max_days_cap: 192000.0, actual_stock: 0.0, days_left: 0.0, order_qty: 60000.0, overstock: 0.0, ds_pct: 0.85, ds_threshold: 122100.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Chimma', id: 'RM-IMK', name: 'หมึกพิมพ์วันที่ (IMK-C211 BK)', category: 'สติ๊กเกอร์/กันชื้น/วัสดุสิ้นเปลือง', unit: 'ตลับ', demand_yr: 2.0, avg_daily: 0.01, lead_time: 5.0, eoq: '1', ss_pct: 0.2, rop_old: 1.0, ss: 1.0, rop_new: 2.0, max_stock: 2.0, max_days: 180.0, max_days_cap: 2.0, actual_stock: 2.0, days_left: 300.0, order_qty: 1.0, overstock: 0.0, ds_pct: 0.85, ds_threshold: 4.0, status: '3. ถึงจุดสั่งซื้อ (เปิด PO)' },
      { source: 'Chimma', id: 'RM-WFMG', name: 'วาฟเฟิลกรอบรสมะม่วง', category: 'วัตถุดิบอาหาร/ผลไม้อบกรอบ', unit: 'kg', demand_yr: 0.0, avg_daily: 0.0, lead_time: 0.0, eoq: '-', ss_pct: 0.25, rop_old: 0.0, ss: 0.0, rop_new: 0.0, max_stock: 0.0, max_days: 46.0, max_days_cap: 0.0, actual_stock: 0.0, days_left: 0.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.8, ds_threshold: 0.0, status: 'ไม่มีแผนใช้ (สต็อก 0)' },
    ],
  },
  Mantra: {
    policies: [
      {
        category: 'วัตถุดิบสด/หลัก',
        ss_pct: 0.15,
        ds_pct: 0.15,
        max_days: 50.0,
        criteria: 'วัตถุดิบอาหาร/น้ำมัน/แป้ง (Lead time สั้น 3-7 วัน คุมอายุการเก็บ)',
      },
      {
        category: 'เครื่องปรุง/สารแต่งกลิ่น',
        ss_pct: 0.3,
        ds_pct: 0.5,
        max_days: 90.0,
        criteria: 'ผงปรุงรสและสารแต่งกลิ่น (รวมตัวที่รอนาน 30-60 วัน)',
      },
      {
        category: 'บรรจุภัณฑ์พิมพ์ลาย/กล่อง',
        ss_pct: 0.25,
        ds_pct: 0.3,
        max_days: 180.0,
        criteria: 'ซองพิมพ์ดิจิตอล ถุงไนล่อน กล่องพิมพ์ลาย/ลูกฟูก (Lead time 15-35 วัน)',
      },
      {
        category: 'วัสดุสิ้นเปลือง/สติ๊กเกอร์',
        ss_pct: 0.2,
        ds_pct: 0.9,
        max_days: 90.0,
        criteria: 'กันชื้น ซองดูดออกซิเจน ฟิล์มแรป สติ๊กเกอร์ (ใช้สม่ำเสมอ ส่งไว)',
      },
    ],
    items: [
      { source: 'Mantra', id: 'RM-POR', name: 'ซองข้าวเกรียบ (รสออริจินัล)', category: 'บรรจุภัณฑ์พิมพ์ลาย/กล่อง', unit: 'ซอง', demand_yr: 6000.0, avg_daily: 20.0, lead_time: 25.0, eoq: '3000', ss_pct: 0.25, rop_old: 500.0, ss: 125.0, rop_new: 625.0, max_stock: 3125.0, max_days: 180.0, max_days_cap: 3600.0, actual_stock: 624.0, days_left: 31.0, order_qty: 3000.0, overstock: 0.0, ds_pct: 0.3, ds_threshold: 4063.0, status: '3. ถึงจุดสั่งซื้อ (เปิด PO)' },
      { source: 'Mantra', id: 'RM-PSAW', name: 'ซองข้าวเกรียบ (รสซาวครีมและหัวหอม)', category: 'บรรจุภัณฑ์พิมพ์ลาย/กล่อง', unit: 'ซอง', demand_yr: 3000.0, avg_daily: 10.0, lead_time: 25.0, eoq: '3000', ss_pct: 0.25, rop_old: 250.0, ss: 63.0, rop_new: 313.0, max_stock: 3063.0, max_days: 180.0, max_days_cap: 1800.0, actual_stock: 1700.0, days_left: 170.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.3, ds_threshold: 3982.0, status: '4. สต็อกปกติ' },
      { source: 'Mantra', id: 'RM-NIRON-2840', name: 'ถุงสุญญากาศซีล 3 ด้าน 28x40 cm.', category: 'บรรจุภัณฑ์พิมพ์ลาย/กล่อง', unit: 'ใบ', demand_yr: 1000.0, avg_daily: 3.33, lead_time: 35.0, eoq: '100', ss_pct: 0.25, rop_old: 117.0, ss: 30.0, rop_new: 147.0, max_stock: 147.0, max_days: 180.0, max_days_cap: 600.0, actual_stock: 500.0, days_left: 150.0, order_qty: 0.0, overstock: 308.0, ds_pct: 0.3, ds_threshold: 192.0, status: '5. ล้นสต็อก / Dead Stock' },
      { source: 'Mantra', id: 'RM-SG10', name: 'กันชื้น Silica gel 10 g.', category: 'วัสดุสิ้นเปลือง/สติ๊กเกอร์', unit: 'pcs', demand_yr: 54000.0, avg_daily: 180.0, lead_time: 15.0, eoq: '1500', ss_pct: 0.2, rop_old: 2700.0, ss: 540.0, rop_new: 3240.0, max_stock: 3240.0, max_days: 90.0, max_days_cap: 16200.0, actual_stock: 5941.0, days_left: 33.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.9, ds_threshold: 6156.0, status: '4. สต็อกปกติ' },
      { source: 'Mantra', id: 'RM-OXY', name: 'ซองดูดออกซิเจน 30 CC.', category: 'วัสดุสิ้นเปลือง/สติ๊กเกอร์', unit: 'pcs', demand_yr: 50400.0, avg_daily: 168.0, lead_time: 7.0, eoq: '8400', ss_pct: 0.2, rop_old: 1176.0, ss: 236.0, rop_new: 1412.0, max_stock: 8636.0, max_days: 90.0, max_days_cap: 15120.0, actual_stock: 8400.0, days_left: 50.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.9, ds_threshold: 16409.0, status: '4. สต็อกปกติ' },
      { source: 'Mantra', id: 'RM-BSB', name: 'กล่อง ลูกชิ้นกุ้งจากพืช 200g', category: 'บรรจุภัณฑ์พิมพ์ลาย/กล่อง', unit: 'ใบ', demand_yr: 1500.0, avg_daily: 5.0, lead_time: 7.0, eoq: '1000', ss_pct: 0.25, rop_old: 35.0, ss: 9.0, rop_new: 44.0, max_stock: 1009.0, max_days: 180.0, max_days_cap: 900.0, actual_stock: 0.0, days_left: 0.0, order_qty: 1000.0, overstock: 0.0, ds_pct: 0.3, ds_threshold: 1312.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Mantra', id: 'RM-PMS', name: 'เนื้อกุ้งจากพืช(ถั่ว)', category: 'วัตถุดิบสด/หลัก', unit: 'kg', demand_yr: 900.0, avg_daily: 3.0, lead_time: 7.0, eoq: '100', ss_pct: 0.15, rop_old: 21.0, ss: 4.0, rop_new: 25.0, max_stock: 104.0, max_days: 50.0, max_days_cap: 150.0, actual_stock: 100.0, days_left: 33.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.15, ds_threshold: 120.0, status: '4. สต็อกปกติ' },
      { source: 'Mantra', id: 'RM-TAP', name: 'แป้งมันสำปะหลัง', category: 'วัตถุดิบสด/หลัก', unit: 'kg', demand_yr: 720.0, avg_daily: 2.4, lead_time: 7.0, eoq: '120', ss_pct: 0.15, rop_old: 17.0, ss: 3.0, rop_new: 20.0, max_stock: 123.0, max_days: 50.0, max_days_cap: 120.0, actual_stock: 0.0, days_left: 0.0, order_qty: 120.0, overstock: 0.0, ds_pct: 0.15, ds_threshold: 142.0, status: '1. หมดสต็อก (วิกฤต)' },
      { source: 'Mantra', id: 'RM-PEP', name: 'พริกไทยขาวป่นแท้ 100%', category: 'เครื่องปรุง/สารแต่งกลิ่น', unit: 'kg', demand_yr: 2.0, avg_daily: 0.01, lead_time: 5.0, eoq: '1', ss_pct: 0.3, rop_old: 1.0, ss: 1.0, rop_new: 2.0, max_stock: 2.0, max_days: 90.0, max_days_cap: 1.0, actual_stock: 3.0, days_left: 450.0, order_qty: 0.0, overstock: 0.0, ds_pct: 0.5, ds_threshold: 3.0, status: '5. ล้นสต็อก / Dead Stock' },
    ],
  },
};

export function recomputeItem(item: InventoryItem): InventoryItem {
  const stock = Number(item.actual_stock) || 0;
  const avg = Number(item.avg_daily) || 0;
  const demand = Number(item.demand_yr) || 0;
  const rop = Number(item.rop_new) || 0;
  const ss = Number(item.ss) || 0;
  const maxStock = Number(item.max_stock) || 0;
  const dsThresh = Number(item.ds_threshold) || 0;
  const eoqNum = parseFloat(String(item.eoq).replace(/[^0-9.]/g, '')) || 0;

  const days_left = avg > 0 ? Math.round(stock / avg) : 0;
  const overstock = dsThresh > 0 && stock > dsThresh ? Math.round(stock - dsThresh) : 0;

  let status: InventoryItem['status'] = '4. สต็อกปกติ';
  let order_qty = 0;

  if (demand <= 0 && stock <= 0) {
    status = 'ไม่มีแผนใช้ (สต็อก 0)';
    order_qty = 0;
  } else if (stock <= 0) {
    status = '1. หมดสต็อก (วิกฤต)';
    order_qty = Math.max(eoqNum, Math.ceil(rop - stock));
  } else if (dsThresh > 0 && stock >= dsThresh) {
    status = '5. ล้นสต็อก / Dead Stock';
    order_qty = 0;
  } else if (ss > 0 && stock < ss) {
    status = '2. รีบสั่งด่วน (ต่ำกว่า SS)';
    order_qty = Math.max(eoqNum, Math.ceil(maxStock - stock));
  } else if (rop > 0 && stock <= rop) {
    status = '3. ถึงจุดสั่งซื้อ (เปิด PO)';
    order_qty = Math.max(eoqNum, Math.ceil(maxStock - stock));
  } else {
    status = '4. สต็อกปกติ';
    order_qty = 0;
  }

  return {
    ...item,
    actual_stock: stock,
    days_left,
    order_qty,
    overstock,
    status,
  };
}

export function findPolicy(source: DataSource, category: string): CategoryPolicy {
  const policies = RAW_DATA[source].policies;
  return (
    policies.find((p) => p.category === category) ||
    policies[0] || {
      category,
      ss_pct: 0.2,
      ds_pct: 0.5,
      max_days: 90,
      criteria: '',
    }
  );
}

export function buildNewItem(input: {
  source: DataSource;
  id: string;
  name: string;
  category: string;
  unit: string;
  demand_yr: number;
  lead_time: number;
  eoq: string;
  actual_stock: number;
  ss_override?: number | null;
  rop_override?: number | null;
  max_stock_override?: number | null;
  ds_threshold_override?: number | null;
}): InventoryItem {
  const policy = findPolicy(input.source, input.category);
  const demand_yr = Math.max(0, Number(input.demand_yr) || 0);
  const avg_daily = Number((demand_yr / 300).toFixed(2));
  const lead_time = Math.max(0, Number(input.lead_time) || 0);
  const rop_old = demand_yr > 0 ? Math.ceil(avg_daily * lead_time) : 0;
  const ss =
    input.ss_override != null && !Number.isNaN(input.ss_override)
      ? Math.max(0, Math.ceil(input.ss_override))
      : demand_yr > 0
        ? Math.max(1, Math.ceil(rop_old * policy.ss_pct))
        : 0;
  const rop_new =
    input.rop_override != null && !Number.isNaN(input.rop_override)
      ? Math.max(0, Math.ceil(input.rop_override))
      : rop_old + ss;
  const eoqNum = parseFloat(String(input.eoq).replace(/[^0-9.]/g, '')) || 0;
  const max_stock =
    input.max_stock_override != null && !Number.isNaN(input.max_stock_override)
      ? Math.max(0, Math.ceil(input.max_stock_override))
      : Math.max(rop_new, Math.ceil(ss + eoqNum));
  const ds_threshold =
    input.ds_threshold_override != null && !Number.isNaN(input.ds_threshold_override)
      ? Math.max(0, Math.ceil(input.ds_threshold_override))
      : Math.ceil(max_stock * (1 + policy.ds_pct));
  const max_days_cap = Math.ceil(avg_daily * policy.max_days);

  const safeIdPart = input.id.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'ITEM';
  const item: InventoryItem = {
    _uid: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${safeIdPart}`,
    source: input.source,
    id: input.id.trim().toUpperCase(),
    name: input.name.trim(),
    category: input.category.trim(),
    unit: input.unit.trim() || 'pcs',
    demand_yr,
    avg_daily,
    lead_time,
    eoq: input.eoq.trim() || '-',
    ss_pct: policy.ss_pct,
    rop_old,
    ss,
    rop_new,
    max_stock,
    max_days: policy.max_days,
    max_days_cap,
    actual_stock: Math.max(0, Number(input.actual_stock) || 0),
    days_left: 0,
    order_qty: 0,
    overstock: 0,
    ds_pct: policy.ds_pct,
    ds_threshold,
    status: '4. สต็อกปกติ',
    isCustom: true,
  };

  return recomputeItem(item);
}

export function cloneInitialItems(): InventoryItem[] {
  const list: InventoryItem[] = [];
  (['Chimma', 'Mantra'] as DataSource[]).forEach((src) => {
    RAW_DATA[src].items.forEach((it, idx) => {
      const safeId = it.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      list.push(
        recomputeItem({
          ...it,
          _uid: `${src}_${idx}_${safeId}`,
        }),
      );
    });
  });
  return list;
}

export const STORAGE_KEY = 'chimma_mantra_inventory_v1';
export const CUSTOM_BACKUP_KEY = 'chimma_mantra_custom_backup_v1';
export const PENDING_UPLOADS_KEY = 'chimma_mantra_pending_uploads_v1';

export function loadStoredItems(): InventoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneInitialItems();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return cloneInitialItems();
    return parsed.map((item) => recomputeItem(item as InventoryItem));
  } catch {
    return cloneInitialItems();
  }
}

export function loadCustomBackupItems(): InventoryItem[] {
  try {
    const fromPrimary = loadStoredItems().filter((it) => it.isCustom);
    const rawBackup = localStorage.getItem(CUSTOM_BACKUP_KEY);
    const fromBackup: InventoryItem[] = rawBackup ? JSON.parse(rawBackup) : [];
    const byUid = new Map<string, InventoryItem>();
    [...fromBackup, ...fromPrimary].forEach((it) => {
      if (it && it.id && it.name) {
        byUid.set(it._uid, recomputeItem({ ...it, isCustom: true }));
      }
    });
    return [...byUid.values()];
  } catch {
    return [];
  }
}

export function removeCustomBackupItem(uid: string): void {
  try {
    const rawBackup = localStorage.getItem(CUSTOM_BACKUP_KEY);
    if (!rawBackup) return;
    const list: InventoryItem[] = JSON.parse(rawBackup);
    const filtered = list.filter((it) => it._uid !== uid);
    localStorage.setItem(CUSTOM_BACKUP_KEY, JSON.stringify(filtered));
  } catch {
    // Ignore storage errors
  }
}

export function loadPendingUploads(): InventoryItem[] {
  try {
    const raw = localStorage.getItem(PENDING_UPLOADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((it) => it && it.id && it.name)
      .map((it) => recomputeItem(it as InventoryItem));
  } catch {
    return [];
  }
}

export function savePendingUploads(items: InventoryItem[]): void {
  try {
    if (items.length === 0) {
      localStorage.removeItem(PENDING_UPLOADS_KEY);
    } else {
      localStorage.setItem(PENDING_UPLOADS_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage errors
  }
}

export function addPendingUploads(newItems: InventoryItem[]): void {
  const existing = loadPendingUploads();
  const byUid = new Map<string, InventoryItem>();
  [...existing, ...newItems].forEach((it) => {
    byUid.set(it._uid, recomputeItem(it));
  });
  savePendingUploads([...byUid.values()]);
}

export function removePendingUpload(uid: string): void {
  const remaining = loadPendingUploads().filter((it) => it._uid !== uid);
  savePendingUploads(remaining);
}

export function saveItemsToStorage(items: InventoryItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues
  }
}
