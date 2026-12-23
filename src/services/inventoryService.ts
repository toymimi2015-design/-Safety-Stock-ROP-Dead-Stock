import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { cloneInitialItems, recomputeItem } from '../data/initialData';
import type { DataSource, InventoryItem, InventoryStatus } from '../types/inventory';
import { ALL_STATUSES } from '../types/inventory';

const VALID_SOURCES: DataSource[] = ['Chimma', 'Mantra'];
const SHARED_COLLECTION = 'sharedInventory';
const WORKSPACE_CONFIG_COLLECTION = 'workspaceConfig';
const WORKSPACE_ID = 'default';

export const ADMIN_EMAIL = 'toymimi2015@gmail.com';

export function sanitizeDocId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `item_${Date.now()}`;
}

function clampString(val: unknown, fallback: string, maxLen: number): string {
  const s = String(val ?? '').trim();
  const safe = s.length > 0 ? s : fallback;
  return safe.slice(0, maxLen);
}

function clampDisplayName(val: string | null | undefined): string {
  const s = String(val ?? '').trim();
  if (!s) return 'สมาชิกทีม';
  // Never store raw email addresses in shared records
  if (s.includes('@')) return s.split('@')[0].slice(0, 80) || 'สมาชิกทีม';
  return s.slice(0, 80);
}

function clampNumber(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, 100000000000);
}

function buildSharedPayload(
  item: InventoryItem,
  actorUid: string,
  actorDisplayName: string | null | undefined,
  creatorUid?: string,
) {
  const recomputed = recomputeItem(item);
  const source: DataSource = VALID_SOURCES.includes(recomputed.source)
    ? recomputed.source
    : 'Chimma';
  const status: InventoryStatus = ALL_STATUSES.includes(recomputed.status)
    ? recomputed.status
    : '4. สต็อกปกติ';

  return {
    workspaceId: WORKSPACE_ID,
    createdBy: sanitizeDocId(creatorUid || recomputed.createdBy || actorUid),
    updatedBy: sanitizeDocId(actorUid),
    updatedByName: clampDisplayName(actorDisplayName),
    source,
    id: clampString(recomputed.id, 'RM-ITEM', 64),
    name: clampString(recomputed.name, 'รายการวัตถุดิบ', 300),
    category: clampString(
      recomputed.category,
      source === 'Chimma' ? 'วัตถุดิบอาหาร/ผลไม้อบกรอบ' : 'วัตถุดิบสด/หลัก',
      120,
    ),
    unit: clampString(recomputed.unit, 'pcs', 40),
    demand_yr: clampNumber(recomputed.demand_yr),
    avg_daily: clampNumber(recomputed.avg_daily),
    lead_time: clampNumber(recomputed.lead_time),
    eoq: String(recomputed.eoq ?? '-').trim().slice(0, 40) || '-',
    ss_pct: clampNumber(recomputed.ss_pct),
    rop_old: clampNumber(recomputed.rop_old),
    ss: clampNumber(recomputed.ss),
    rop_new: clampNumber(recomputed.rop_new),
    max_stock: clampNumber(recomputed.max_stock),
    max_days: clampNumber(recomputed.max_days),
    max_days_cap: clampNumber(recomputed.max_days_cap),
    actual_stock: clampNumber(recomputed.actual_stock),
    days_left: clampNumber(recomputed.days_left),
    order_qty: clampNumber(recomputed.order_qty),
    overstock: clampNumber(recomputed.overstock),
    ds_pct: clampNumber(recomputed.ds_pct),
    ds_threshold: clampNumber(recomputed.ds_threshold),
    status,
    isCustom: Boolean(recomputed.isCustom),
  };
}

function docDataToInventoryItem(docId: string, data: Record<string, unknown>): InventoryItem {
  const rawItem: InventoryItem = {
    _uid: docId,
    source: data.source === 'Mantra' ? 'Mantra' : 'Chimma',
    id: String(data.id ?? ''),
    name: String(data.name ?? ''),
    category: String(data.category ?? ''),
    unit: String(data.unit ?? 'pcs'),
    demand_yr: Number(data.demand_yr) || 0,
    avg_daily: Number(data.avg_daily) || 0,
    lead_time: Number(data.lead_time) || 0,
    eoq: String(data.eoq ?? '-'),
    ss_pct: Number(data.ss_pct) || 0,
    rop_old: Number(data.rop_old) || 0,
    ss: Number(data.ss) || 0,
    rop_new: Number(data.rop_new) || 0,
    max_stock: Number(data.max_stock) || 0,
    max_days: Number(data.max_days) || 0,
    max_days_cap: Number(data.max_days_cap) || 0,
    actual_stock: Number(data.actual_stock) || 0,
    days_left: Number(data.days_left) || 0,
    order_qty: Number(data.order_qty) || 0,
    overstock: Number(data.overstock) || 0,
    ds_pct: Number(data.ds_pct) || 0,
    ds_threshold: Number(data.ds_threshold) || 0,
    status: ALL_STATUSES.includes(data.status as InventoryStatus)
      ? (data.status as InventoryStatus)
      : '4. สต็อกปกติ',
    isCustom: Boolean(data.isCustom),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : undefined,
    updatedByName:
      typeof data.updatedByName === 'string' ? data.updatedByName : undefined,
  };
  return recomputeItem(rawItem);
}

function sortSharedItems(items: InventoryItem[]): InventoryItem[] {
  return [...items].sort((a, b) => {
    if (Boolean(a.isCustom) !== Boolean(b.isCustom)) {
      return a.isCustom ? -1 : 1;
    }
    return a._uid.localeCompare(b._uid);
  });
}

export async function ensureSharedWorkspaceSeeded(
  actorUid: string,
  actorDisplayName: string | null | undefined,
  localItems: InventoryItem[],
): Promise<{ seeded: boolean; migratedCount: number }> {
  const statePath = `${WORKSPACE_CONFIG_COLLECTION}/state`;
  let isSeeded = false;

  try {
    const stateRef = doc(db, WORKSPACE_CONFIG_COLLECTION, 'state');
    const stateSnap = await getDocFromServer(stateRef).catch(() => getDoc(stateRef));
    isSeeded = stateSnap.exists() && stateSnap.data()?.seeded === true;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, statePath);
  }

  if (isSeeded) {
    return { seeded: false, migratedCount: 0 };
  }

  // Gather any legacy private items from the signing-in user to migrate seamlessly
  let legacyItems: InventoryItem[] = [];
  try {
    const legacyQ = query(
      collection(db, 'users', actorUid, 'inventoryItems'),
      where('ownerId', '==', actorUid),
      limit(500),
    );
    const legacySnap = await getDocs(legacyQ);
    legacyItems = legacySnap.docs.map((d) => docDataToInventoryItem(d.id, d.data()));
  } catch {
    legacyItems = [];
  }

  const baseline = cloneInitialItems();
  const editSource = new Map<string, InventoryItem>();
  localItems.forEach((it) => editSource.set(sanitizeDocId(it._uid), it));
  legacyItems.forEach((it) => editSource.set(sanitizeDocId(it._uid), it));

  const merged: InventoryItem[] = baseline.map((baseItem) => {
    const safeUid = sanitizeDocId(baseItem._uid);
    const match = editSource.get(safeUid);
    if (match && match.actual_stock !== baseItem.actual_stock) {
      return recomputeItem({
        ...baseItem,
        _uid: safeUid,
        actual_stock: match.actual_stock,
      });
    }
    return { ...baseItem, _uid: safeUid };
  });

  const baselineIds = new Set(merged.map((m) => m._uid));
  const customMap = new Map<string, InventoryItem>();
  [...localItems, ...legacyItems].forEach((it) => {
    const safeUid = sanitizeDocId(it._uid);
    if (it.isCustom && !baselineIds.has(safeUid)) {
      customMap.set(safeUid, { ...recomputeItem(it), _uid: safeUid });
    }
  });
  const customItems = [...customMap.values()];
  const allToSeed = [...customItems, ...merged];

  try {
    const chunkSize = 400;
    for (let i = 0; i < allToSeed.length; i += chunkSize) {
      const batch = writeBatch(db);
      allToSeed.slice(i, i + chunkSize).forEach((it) => {
        const docRef = doc(db, SHARED_COLLECTION, it._uid);
        batch.set(docRef, {
          ...buildSharedPayload(it, actorUid, actorDisplayName, actorUid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    await setDoc(doc(db, WORKSPACE_CONFIG_COLLECTION, 'state'), {
      workspaceId: WORKSPACE_ID,
      seeded: true,
      createdBy: sanitizeDocId(actorUid),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SHARED_COLLECTION);
  }

  return { seeded: true, migratedCount: customItems.length };
}

export async function findLegacyCustomItems(actorUid: string): Promise<InventoryItem[]> {
  try {
    const legacyQ = query(
      collection(db, 'users', actorUid, 'inventoryItems'),
      where('ownerId', '==', actorUid),
      limit(500),
    );
    const legacySnap = await getDocs(legacyQ);
    return legacySnap.docs
      .map((d) => docDataToInventoryItem(d.id, d.data()))
      .filter((it) => it.isCustom);
  } catch {
    return [];
  }
}

export async function fetchSharedInventoryOnce(): Promise<InventoryItem[]> {
  const q = query(
    collection(db, SHARED_COLLECTION),
    where('workspaceId', '==', WORKSPACE_ID),
    limit(500),
  );
  try {
    const snapshot = await getDocsFromServer(q).catch(() => getDocs(q));
    const parsed = snapshot.docs.map((d) => docDataToInventoryItem(d.id, d.data()));
    return sortSharedItems(parsed);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SHARED_COLLECTION);
  }
}

export function subscribeSharedInventory(
  onItems: (items: InventoryItem[], fromServer: boolean) => void,
  onError: (err: unknown) => void,
): () => void {
  const q = query(
    collection(db, SHARED_COLLECTION),
    where('workspaceId', '==', WORKSPACE_ID),
    limit(500),
  );

  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache && snapshot.empty) {
        return;
      }
      const parsed = snapshot.docs.map((d) => docDataToInventoryItem(d.id, d.data()));
      onItems(sortSharedItems(parsed), !snapshot.metadata.fromCache);
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, SHARED_COLLECTION);
      } catch {
        // Error already logged and surfaced via onError
      }
    },
  );
}

export async function saveNewSharedItem(
  actorUid: string,
  actorDisplayName: string | null | undefined,
  item: InventoryItem,
): Promise<InventoryItem> {
  const safeUid = sanitizeDocId(item._uid);
  const path = `${SHARED_COLLECTION}/${safeUid}`;
  const payload = buildSharedPayload(item, actorUid, actorDisplayName, actorUid);

  try {
    await setDoc(doc(db, SHARED_COLLECTION, safeUid), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    ...recomputeItem(item),
    _uid: safeUid,
    createdBy: payload.createdBy,
    updatedByName: payload.updatedByName,
  };
}

export async function saveBatchSharedItems(
  actorUid: string,
  actorDisplayName: string | null | undefined,
  items: InventoryItem[],
): Promise<InventoryItem[]> {
  const normalized = items.map((it) => ({
    ...recomputeItem(it),
    _uid: sanitizeDocId(it._uid),
    createdBy: sanitizeDocId(actorUid),
    updatedByName: clampDisplayName(actorDisplayName),
  }));

  try {
    const chunkSize = 400;
    for (let i = 0; i < normalized.length; i += chunkSize) {
      const batch = writeBatch(db);
      normalized.slice(i, i + chunkSize).forEach((it) => {
        const ref = doc(db, SHARED_COLLECTION, it._uid);
        batch.set(ref, {
          ...buildSharedPayload(it, actorUid, actorDisplayName, actorUid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SHARED_COLLECTION);
  }

  return normalized;
}

export async function syncSharedStockUpdate(
  actorUid: string,
  actorDisplayName: string | null | undefined,
  item: InventoryItem,
): Promise<void> {
  const safeUid = sanitizeDocId(item._uid);
  const path = `${SHARED_COLLECTION}/${safeUid}`;
  const recomputed = recomputeItem(item);

  try {
    await updateDoc(doc(db, SHARED_COLLECTION, safeUid), {
      actual_stock: clampNumber(recomputed.actual_stock),
      days_left: clampNumber(recomputed.days_left),
      order_qty: clampNumber(recomputed.order_qty),
      overstock: clampNumber(recomputed.overstock),
      status: recomputed.status,
      updatedBy: sanitizeDocId(actorUid),
      updatedByName: clampDisplayName(actorDisplayName),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSharedItem(uid: string): Promise<void> {
  const safeUid = sanitizeDocId(uid);
  const path = `${SHARED_COLLECTION}/${safeUid}`;

  try {
    await deleteDoc(doc(db, SHARED_COLLECTION, safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetSharedInventory(
  actorUid: string,
  actorDisplayName: string | null | undefined,
  existingItems: InventoryItem[],
  freshItems: InventoryItem[],
): Promise<InventoryItem[]> {
  const normalizedFresh = freshItems.map((it) => ({
    ...recomputeItem(it),
    _uid: sanitizeDocId(it._uid),
    createdBy: sanitizeDocId(actorUid),
    updatedByName: clampDisplayName(actorDisplayName),
  }));
  const freshIds = new Set(normalizedFresh.map((i) => i._uid));

  try {
    const toDelete = existingItems.filter((it) => !freshIds.has(sanitizeDocId(it._uid)));
    const chunkSize = 400;
    for (let i = 0; i < toDelete.length; i += chunkSize) {
      const batch = writeBatch(db);
      toDelete.slice(i, i + chunkSize).forEach((it) => {
        batch.delete(doc(db, SHARED_COLLECTION, sanitizeDocId(it._uid)));
      });
      await batch.commit();
    }

    for (let i = 0; i < normalizedFresh.length; i += chunkSize) {
      const batch = writeBatch(db);
      normalizedFresh.slice(i, i + chunkSize).forEach((it) => {
        batch.set(doc(db, SHARED_COLLECTION, it._uid), {
          ...buildSharedPayload(it, actorUid, actorDisplayName, actorUid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SHARED_COLLECTION);
  }

  return normalizedFresh;
}
