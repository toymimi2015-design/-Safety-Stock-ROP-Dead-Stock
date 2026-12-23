import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertTriangle,
  Cloud,
  Download,
  FileCode,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Upload,
} from 'lucide-react';
import KpiStrip from './components/KpiStrip';
import OverviewCharts from './components/OverviewCharts';
import InventoryTable from './components/InventoryTable';
import PolicyView from './components/PolicyView';
import AddItemModal from './components/AddItemModal';
import { auth, googleProvider } from './firebase';
import {
  addPendingUploads,
  cloneInitialItems,
  loadCustomBackupItems,
  loadPendingUploads,
  loadStoredItems,
  recomputeItem,
  removeCustomBackupItem,
  removePendingUpload,
  saveItemsToStorage,
  savePendingUploads,
} from './data/initialData';
import {
  ADMIN_EMAIL,
  deleteSharedItem,
  ensureSharedWorkspaceSeeded,
  fetchSharedInventoryOnce,
  findLegacyCustomItems,
  resetSharedInventory,
  sanitizeDocId,
  saveBatchSharedItems,
  saveNewSharedItem,
  subscribeSharedInventory,
  syncSharedStockUpdate,
} from './services/inventoryService';
import type {
  ActiveTab,
  DataSource,
  InventoryItem,
  InventoryStatus,
  SourceFilter,
} from './types/inventory';
import {
  downloadSnapshotHtml,
  exportItemsToCSV,
  parseCSVToItems,
} from './utils/exportImport';

function formatReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'สิทธิ์เข้าถึงฐานข้อมูลถูกปฏิเสธ กรุณาออกจากระบบแล้วเข้าสู่ระบบด้วย Google ใหม่อีกครั้ง';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ กรุณาอนุญาตป๊อปอัปแล้วกดเข้าสู่ระบบอีกครั้ง';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'โดเมนนี้ยังไม่ได้รับอนุญาตใน Firebase Authentication (กรุณาเพิ่มโดเมนใน Authorized domains)';
  }
  if (raw.includes('Quota exceeded')) {
    return 'เกินโควต้าฐานข้อมูลวันนี้แล้ว กรุณารอรีเซ็ตวันถัดไป';
  }
  if (raw.includes('client is offline') || raw.includes('unavailable')) {
    return 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองรีเฟรช';
  }
  return 'เกิดข้อผิดพลาดในการซิงค์ฐานข้อมูล กรุณากด "ดึงข้อมูลล่าสุด" เพื่อลองใหม่';
}

export default function App() {
  const [items, setItems] = useState<InventoryItem[]>(() => loadStoredItems());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [pendingCount, setPendingCount] = useState(() => loadPendingUploads().length);
  const [unmergedLocalItems, setUnmergedLocalItems] = useState<InventoryItem[]>([]);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('ALL');
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | InventoryStatus>('ALL');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const itemsRef = useRef<InventoryItem[]>(items);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );

  useEffect(() => {
    itemsRef.current = items;
    saveItemsToStorage(items);
  }, [items]);

  const formatSyncTime = useCallback(() => {
    try {
      return new Date().toLocaleTimeString('th-TH', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return null;
    }
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3800);
  }, []);

  // Listen for Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Seed shared workspace once, flush pending local queue, & subscribe live across all devices
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setCloudConnected(false);
      setLastSyncedAt(null);
      setSyncError(null);
      setUnmergedLocalItems([]);
      setPendingCount(loadPendingUploads().length);
      return;
    }

    let cancelled = false;
    let unsubscribeSnapshot: (() => void) | null = null;

    const connectShared = async () => {
      setSyncing(true);
      setSyncError(null);
      try {
        const pendingQueue = loadPendingUploads();
        const backupCustoms = loadCustomBackupItems();
        const legacyCustoms = await findLegacyCustomItems(user.uid);
        const combinedLocal = new Map<string, InventoryItem>();
        [...backupCustoms, ...legacyCustoms, ...pendingQueue, ...itemsRef.current].forEach(
          (it) => {
            combinedLocal.set(sanitizeDocId(it._uid), it);
          },
        );

        const seedResult = await ensureSharedWorkspaceSeeded(
          user.uid,
          user.displayName || user.email,
          [...combinedLocal.values()],
        );

        if (cancelled) return;

        // Auto-flush any items entered while signed out or after a failed cloud write
        let flushedCount = 0;
        if (pendingQueue.length > 0 && !seedResult.seeded) {
          await saveBatchSharedItems(
            user.uid,
            user.displayName || user.email,
            pendingQueue,
          );
          savePendingUploads([]);
          setPendingCount(0);
          flushedCount = pendingQueue.length;
        } else if (seedResult.seeded) {
          savePendingUploads([]);
          setPendingCount(0);
        }

        if (seedResult.seeded && seedResult.migratedCount > 0) {
          showToast(
            `ย้ายข้อมูลที่เพิ่มไว้ขึ้นฐานข้อมูลกลางสำเร็จ ${seedResult.migratedCount} รายการ`,
          );
        } else if (flushedCount > 0) {
          showToast(
            `ซิงค์รายการที่กรอกค้างไว้ขึ้นฐานข้อมูลกลางสำเร็จ ${flushedCount} รายการ`,
          );
        } else if (seedResult.seeded) {
          showToast('เปิดใช้งานฐานข้อมูลกลางเรียบร้อยแล้ว');
        }

        unsubscribeSnapshot = subscribeSharedInventory(
          (cloudItems, fromServer) => {
            if (cancelled) return;
            itemsRef.current = cloudItems;
            setItems(cloudItems);
            setCloudConnected(true);
            if (fromServer) {
              setLastSyncedAt(formatSyncTime());
            }
            setSyncError(null);
            setSyncing(false);

            const cloudIds = new Set(cloudItems.map((c) => sanitizeDocId(c._uid)));
            const extraMap = new Map<string, InventoryItem>();
            [...backupCustoms, ...legacyCustoms].forEach((b) => {
              const sid = sanitizeDocId(b._uid);
              if (b.isCustom && !cloudIds.has(sid)) {
                extraMap.set(sid, b);
              }
            });
            setUnmergedLocalItems([...extraMap.values()]);
          },
          (error) => {
            if (cancelled) return;
            setCloudConnected(false);
            setSyncing(false);
            setSyncError(formatReadableError(error));
          },
        );
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setCloudConnected(false);
          setSyncing(false);
          setSyncError(formatReadableError(err));
        }
      }
    };

    const refreshOnWake = () => {
      if (document.visibilityState === 'visible') {
        void fetchSharedInventoryOnce()
          .then((freshCloud) => {
            if (cancelled) return;
            itemsRef.current = freshCloud;
            setItems(freshCloud);
            setCloudConnected(true);
            setLastSyncedAt(formatSyncTime());
            setSyncError(null);
          })
          .catch(() => {
            // Live subscription continues retrying automatically
          });
      }
    };

    void connectShared();
    document.addEventListener('visibilitychange', refreshOnWake);
    window.addEventListener('online', refreshOnWake);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', refreshOnWake);
      window.removeEventListener('online', refreshOnWake);
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
      }
    };
  }, [authReady, user, showToast, formatSyncTime]);

  useEffect(() => {
    if (!confirmReset) return;
    const t = window.setTimeout(() => setConfirmReset(false), 4500);
    return () => window.clearTimeout(t);
  }, [confirmReset]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        const msg = formatReadableError(err);
        setSyncError(msg);
        showToast(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setCloudConnected(false);
      setSyncError(null);
      showToast('ออกจากระบบแล้ว');
    } catch {
      showToast('ออกจากระบบไม่สำเร็จ');
    }
  };

  const handleManualRefresh = async () => {
    if (!user) return;
    setSyncing(true);
    setSyncError(null);
    try {
      const freshCloud = await fetchSharedInventoryOnce();
      itemsRef.current = freshCloud;
      setItems(freshCloud);
      setCloudConnected(true);
      setLastSyncedAt(formatSyncTime());
      showToast(`ดึงข้อมูลล่าสุดจากฐานข้อมูลกลางแล้ว (${freshCloud.length} รายการ)`);
    } catch (err) {
      const msg = formatReadableError(err);
      setSyncError(msg);
      showToast(msg);
    } finally {
      setSyncing(false);
    }
  };

  const handleRecoverLocalItems = async () => {
    if (!user || unmergedLocalItems.length === 0) return;
    setSyncing(true);
    setSyncError(null);
    try {
      const saved = await saveBatchSharedItems(
        user.uid,
        user.displayName || user.email,
        unmergedLocalItems,
      );
      setUnmergedLocalItems([]);
      savePendingUploads([]);
      setPendingCount(0);
      showToast(
        `อัปโหลดรายการที่ค้างอยู่ขึ้นฐานข้อมูลกลางสำเร็จ ${saved.length.toLocaleString()} รายการ`,
      );
    } catch (err) {
      const msg = formatReadableError(err);
      setSyncError(msg);
      showToast(msg);
    } finally {
      setSyncing(false);
    }
  };

  const canDeleteItem = useCallback(
    (item: InventoryItem) => {
      if (!user) return true;
      if (isAdmin) return true;
      return item.createdBy === user.uid;
    },
    [isAdmin, user],
  );

  const scopedItems = useMemo(
    () => items.filter((it) => sourceFilter === 'ALL' || it.source === sourceFilter),
    [items, sourceFilter],
  );

  const chimmaCount = useMemo(
    () => items.filter((i) => i.source === 'Chimma').length,
    [items],
  );
  const mantraCount = useMemo(
    () => items.filter((i) => i.source === 'Mantra').length,
    [items],
  );
  const customCount = useMemo(
    () => items.filter((i) => i.isCustom).length,
    [items],
  );

  const handleSelectSource = (nextSource: SourceFilter) => {
    setSourceFilter(nextSource);
    const availableCats = new Set(
      items
        .filter((i) => nextSource === 'ALL' || i.source === nextSource)
        .map((i) => i.category),
    );
    if (categoryFilter !== 'ALL' && !availableCats.has(categoryFilter)) {
      setCategoryFilter('ALL');
    }
  };

  const handleJumpToStatus = useCallback((status: InventoryStatus) => {
    setStatusFilter(status);
    setActiveTab('table');
  }, []);

  const handleUpdateStock = useCallback(
    (uid: string, nextStock: number) => {
      const currentItem = itemsRef.current.find((it) => it._uid === uid);
      if (!currentItem) return;

      const committed = recomputeItem({ ...currentItem, actual_stock: nextStock });
      const nextList = itemsRef.current.map((it) => (it._uid === uid ? committed : it));
      itemsRef.current = nextList;
      setItems(nextList);

      if (user) {
        void syncSharedStockUpdate(
          user.uid,
          user.displayName || user.email,
          committed,
        )
          .then(() => {
            setSyncError(null);
            setLastSyncedAt(formatSyncTime());
            showToast(
              `อัปเดต ${committed.id} เป็น ${nextStock.toLocaleString()} (ซิงค์ทุกเครื่องแล้ว)`,
            );
          })
          .catch((err) => {
            const msg = formatReadableError(err);
            setSyncError(msg);
            showToast(msg);
          });
      } else {
        showToast(
          `อัปเดต ${committed.id} ในเครื่องนี้แล้ว (เข้าสู่ระบบ Google เพื่อแชร์ทุกเครื่อง)`,
        );
      }
    },
    [formatSyncTime, showToast, user],
  );

  const handleAddItem = useCallback(
    (newItem: InventoryItem) => {
      const nextList = [newItem, ...itemsRef.current];
      itemsRef.current = nextList;
      setItems(nextList);
      setActiveTab('table');

      if (user) {
        void saveNewSharedItem(user.uid, user.displayName || user.email, newItem)
          .then(() => {
            removePendingUpload(newItem._uid);
            setPendingCount(loadPendingUploads().length);
            setSyncError(null);
            setLastSyncedAt(formatSyncTime());
            showToast(
              `บันทึก ${newItem.id} ขึ้นฐานข้อมูลกลางแล้ว (ทุกคนเห็นร่วมกัน)`,
            );
          })
          .catch((err) => {
            addPendingUploads([newItem]);
            setPendingCount(loadPendingUploads().length);
            const msg = formatReadableError(err);
            setSyncError(msg);
            showToast(msg);
          });
      } else {
        addPendingUploads([newItem]);
        setPendingCount(loadPendingUploads().length);
        showToast(
          `บันทึก ${newItem.id} ไว้รอซิงค์แล้ว — กดเข้าสู่ระบบ Google เพื่อส่งขึ้นทุกเครื่องทันที`,
        );
      }
    },
    [formatSyncTime, showToast, user],
  );

  const handleDeleteItem = useCallback(
    (uid: string) => {
      const target = items.find((i) => i._uid === uid);
      if (target && !canDeleteItem(target)) {
        showToast('ลบได้เฉพาะรายการที่คุณเพิ่มหรือผู้ดูแลระบบ');
        return;
      }
      setItems((prev) => prev.filter((i) => i._uid !== uid));
      removePendingUpload(uid);
      removeCustomBackupItem(uid);
      setPendingCount(loadPendingUploads().length);

      if (user) {
        void deleteSharedItem(uid)
          .then(() => {
            setSyncError(null);
            if (target) showToast(`ลบรายการ ${target.id} ออกจากฐานข้อมูลกลางแล้ว`);
          })
          .catch((err) => {
            const msg = formatReadableError(err);
            setSyncError(msg);
            showToast(msg);
          });
      } else if (target) {
        showToast(`ลบรายการ ${target.id} แล้ว`);
      }
    },
    [canDeleteItem, items, showToast, user],
  );

  const handleResetStock = () => {
    if (user && !isAdmin) {
      showToast('เฉพาะผู้ดูแลระบบเท่านั้นที่สามารถรีเซ็ตฐานข้อมูลกลางได้');
      return;
    }
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    const fresh = cloneInitialItems();
    const prevSnapshot = itemsRef.current;
    setItems(fresh);
    savePendingUploads([]);
    setPendingCount(0);
    setSearch('');
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
    setConfirmReset(false);

    if (user && isAdmin) {
      setSyncing(true);
      void resetSharedInventory(
        user.uid,
        user.displayName || user.email,
        prevSnapshot,
        fresh,
      )
        .then(() => {
          setSyncError(null);
          showToast('รีเซ็ตฐานข้อมูลกลางกลับเป็นค่าเริ่มต้นเรียบร้อยแล้ว');
        })
        .catch((err) => {
          const msg = formatReadableError(err);
          setSyncError(msg);
          showToast(msg);
        })
        .finally(() => setSyncing(false));
    } else {
      showToast('รีเซ็ตข้อมูลกลับเป็นค่าเริ่มต้นเรียบร้อยแล้ว');
    }
  };

  const handleImportCSV = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const { items: imported, errors } = parseCSVToItems(text);
      if (imported.length === 0) {
        showToast(errors[0] || 'ไม่พบข้อมูลที่นำเข้าได้จากไฟล์ CSV');
        return;
      }
      setItems((prev) => [...imported, ...prev]);
      setActiveTab('table');

      if (user) {
        setSyncing(true);
        void saveBatchSharedItems(
          user.uid,
          user.displayName || user.email,
          imported,
        )
          .then(() => {
            setSyncError(null);
            showToast(
              `นำเข้า ${imported.length.toLocaleString()} รายการขึ้นฐานข้อมูลกลางแล้ว`,
            );
          })
          .catch((err) => {
            addPendingUploads(imported);
            setPendingCount(loadPendingUploads().length);
            const msg = formatReadableError(err);
            setSyncError(msg);
            showToast(msg);
          })
          .finally(() => setSyncing(false));
      } else {
        addPendingUploads(imported);
        setPendingCount(loadPendingUploads().length);
        showToast(
          `นำเข้า ${imported.length.toLocaleString()} รายการไว้รอซิงค์ — เข้าสู่ระบบ Google เพื่อส่งขึ้นทุกเครื่อง`,
        );
      }
    };
    reader.onerror = () => {
      showToast('ไม่สามารถอ่านไฟล์ CSV ได้');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleExportCSV = () => {
    const q = search.trim().toLowerCase();
    const filtered = scopedItems.filter((it) => {
      const matchQ =
        !q ||
        it.id.toLowerCase().includes(q) ||
        it.name.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'ALL' || it.category === categoryFilter;
      const matchSt = statusFilter === 'ALL' || it.status === statusFilter;
      return matchQ && matchCat && matchSt;
    });
    exportItemsToCSV(filtered, sourceFilter);
    showToast(`ส่งออก CSV จำนวน ${filtered.length.toLocaleString()} รายการแล้ว`);
  };

  const handleDownloadHtml = () => {
    downloadSnapshotHtml(scopedItems, sourceFilter);
    showToast('ดาวน์โหลดไฟล์ HTML เรียบร้อยแล้ว');
  };

  const defaultModalSource: DataSource =
    sourceFilter === 'Mantra' ? 'Mantra' : 'Chimma';

  const canShowReset = !user || isAdmin;

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-900">
      {/* Top Bar: strict 1-row, 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-8 px-4 sm:px-6 h-16">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Chimma &amp; Mantra
          </a>

          <nav
            aria-label="เมนูหลัก"
            className="flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'overview'
                  ? 'border-blue-600 text-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              ภาพรวม
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('table')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'table'
                  ? 'border-blue-600 text-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              ตารางคำนวณ
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('policy')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'policy'
                  ? 'border-blue-600 text-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              นโยบาย
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            เพิ่มรายการ
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1600px] px-4 sm:px-6 py-6 space-y-6">
        {/* Shared Cloud Persistence Bar */}
        {authReady && !user && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <div className="flex items-start sm:items-center gap-2.5 text-sm text-amber-950">
              <Cloud className="h-4 w-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>
                ยังไม่ได้เข้าสู่ระบบ Google — ข้อมูลที่เห็นเป็นข้อมูลเริ่มต้นในเครื่องนี้เท่านั้น กดเข้าสู่ระบบเพื่อดึงข้อมูลล่าสุดจากฐานข้อมูลกลาง
                {pendingCount > 0
                  ? ` (มีรายการรอซิงค์จากเครื่องนี้ ${pendingCount} รายการ)`
                  : ''}
              </span>
            </div>
            <button
              type="button"
              disabled={signingIn}
              onClick={handleSignIn}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
            </button>
          </div>
        )}

        {authReady && user && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-700">
              <Cloud
                className={`h-4 w-4 shrink-0 ${
                  syncError
                    ? 'text-red-600'
                    : cloudConnected
                      ? 'text-emerald-600'
                      : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <span className="font-medium text-slate-900">
                {syncing
                  ? 'กำลังซิงค์ฐานข้อมูลกลาง...'
                  : cloudConnected
                    ? `เชื่อมต่อฐานข้อมูลกลางแล้ว (${items.length} รายการ${customCount > 0 ? ` · เพิ่มใหม่ ${customCount}` : ''})`
                    : 'กำลังรอเชื่อมต่อฐานข้อมูลกลาง'}
              </span>
              {cloudConnected && lastSyncedAt && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    ซิงค์ล่าสุด {lastSyncedAt}
                  </span>
                </>
              )}
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-600 truncate max-w-[260px]">
                {user.displayName || user.email}
              </span>
              {isAdmin && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-blue-700 font-medium">ผู้ดูแล</span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {unmergedLocalItems.length > 0 && (
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleRecoverLocalItems}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                >
                  อัปโหลดรายการค้างขึ้นคลาวด์ ({unmergedLocalItems.length})
                </button>
              )}
              <button
                type="button"
                disabled={syncing}
                onClick={handleManualRefresh}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                ดึงข้อมูลล่าสุด
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                ออกจากระบบ
              </button>
            </div>
          </div>
        )}

        {syncError && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <div className="flex items-start sm:items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>{syncError}</span>
            </div>
            {user && (
              <button
                type="button"
                onClick={handleManualRefresh}
                className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0"
              >
                ลองใหม่
              </button>
            )}
          </div>
        )}

        {/* Workspace Heading & Actions */}
        <section className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Warehouse &amp; Inventory Alert System</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Chimma {chimmaCount} รายการ</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Mantra {mantraCount} รายการ</span>
            </div>
            <h1
              className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              ระบบติดตาม Safety Stock, ROP &amp; Dead Stock
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              แก้ไขยอดคงเหลือจริงได้โดยตรงในตาราง เพิ่มรายการใหม่ หรือนำเข้าไฟล์ CSV เพื่อซิงค์ข้อมูลร่วมกันทุกเครื่อง
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="เลือกชุดข้อมูล"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
              {(
                [
                  { id: 'ALL', label: 'รวมทั้งหมด' },
                  { id: 'Chimma', label: 'Chimma' },
                  { id: 'Mantra', label: 'Mantra' },
                ] as { id: SourceFilter; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectSource(opt.id)}
                  className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    sourceFilter === opt.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleImportCSV}
              className="hidden"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              นำเข้า CSV
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              ส่งออก CSV
            </button>

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <FileCode className="h-4 w-4" aria-hidden="true" />
              ดาวน์โหลด HTML
            </button>

            {canShowReset && (
              <button
                type="button"
                onClick={handleResetStock}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  confirmReset
                    ? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {confirmReset ? 'กดยืนยันรีเซ็ต' : 'รีเซ็ตยอด'}
              </button>
            )}
          </div>
        </section>

        {/* KPI Cards */}
        <KpiStrip
          items={scopedItems}
          activeStatus={statusFilter}
          onSelectStatus={handleJumpToStatus}
        />

        {/* Active View */}
        {activeTab === 'overview' && (
          <OverviewCharts
            allItems={items}
            scopedItems={scopedItems}
            onSelectStatus={handleJumpToStatus}
          />
        )}

        {activeTab === 'table' && (
          <InventoryTable
            scopedItems={scopedItems}
            search={search}
            onSearchChange={setSearch}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onUpdateStock={handleUpdateStock}
            onDeleteItem={handleDeleteItem}
            canDeleteItem={canDeleteItem}
            onClearFilters={() => {
              setSearch('');
              setCategoryFilter('ALL');
              setStatusFilter('ALL');
            }}
            onOpenAddModal={() => setIsAddOpen(true)}
          />
        )}

        {activeTab === 'policy' && (
          <PolicyView sourceFilter={sourceFilter} items={items} />
        )}
      </main>

      <AddItemModal
        isOpen={isAddOpen}
        defaultSource={defaultModalSource}
        isSignedIn={Boolean(user)}
        onClose={() => setIsAddOpen(false)}
        onAddItem={handleAddItem}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
