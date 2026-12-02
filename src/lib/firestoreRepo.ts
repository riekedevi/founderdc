import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import { getDefaultFounderProfile, getInitialSeedPayload } from './seedData';
import type {
  ActivityLog,
  AppDataState,
  BusinessRecord,
  DocumentRecord,
  FinancialTransaction,
  FounderUserDoc,
  MarketingItem,
  OperationalOrder,
  PartnershipItem,
  ProjectItem,
  RegionalBranch,
  TeamMember,
  WorkspaceItem,
} from '../types/dampingcare';

function sanitizeData<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key === 'id' || value === undefined) continue;
    result[key] = value;
  }
  return result;
}

export function makeId(prefix = 'dc'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export async function ensureFounderWorkspaceInitialized(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const existingUserSnap = await getDoc(userRef);

    if (!existingUserSnap.exists()) {
      const role: 'founder' | 'admin' =
        user.email === 'RiekeDeviF@gmail.com' ? 'admin' : 'founder';
      await setDoc(userRef, {
        ownerUid: user.uid,
        email: user.email || 'founder@dampingcare.id',
        displayName: user.displayName || 'Founder Dampingcare',
        role,
        founderProfile: getDefaultFounderProfile(user.displayName || undefined),
        aiModelPreference: 'gemini-4-hydrogen',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const regionsSnap = await getDocs(
        query(collection(db, 'users', user.uid, 'regions'), where('ownerUid', '==', user.uid)),
      );
      if (regionsSnap.empty) {
        await seedDemoDataForUser(user.uid);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function seedDemoDataForUser(uid: string): Promise<void> {
  const todayIso = new Date().toISOString().slice(0, 10);
  const seed = getInitialSeedPayload(todayIso);
  const batch = writeBatch(db);

  const enqueueCollection = <T extends Record<string, unknown>>(
    subCol: string,
    prefix: string,
    items: T[],
  ) => {
    for (const item of items) {
      const docId = makeId(prefix);
      const ref = doc(db, 'users', uid, subCol, docId);
      batch.set(ref, {
        ...sanitizeData(item),
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  };

  enqueueCollection('businessRecords', 'biz', seed.businessRecords);
  enqueueCollection('regions', 'reg', seed.regions);
  enqueueCollection('teamMembers', 'tim', seed.teamMembers);
  enqueueCollection('operations', 'ops', seed.operations);
  enqueueCollection('transactions', 'tx', seed.transactions);
  enqueueCollection('projects', 'prj', seed.projects);
  enqueueCollection('marketingItems', 'mkt', seed.marketingItems);
  enqueueCollection('partnerships', 'ptr', seed.partnerships);
  enqueueCollection('documents', 'doc', seed.documents);
  enqueueCollection('workspaceItems', 'wrk', seed.workspaceItems);

  const logId = makeId('log');
  batch.set(doc(db, 'users', uid, 'activityLogs', logId), {
    ownerUid: uid,
    module: 'Sistem',
    action: 'Inisialisasi Workspace Founder Dampingcare Space',
    detail: 'Data awal 7 wilayah dan modul manajemen berhasil disiapkan.',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/seed`);
  }
}

export async function clearAndResetDemoData(uid: string): Promise<void> {
  const subCols = [
    'businessRecords',
    'regions',
    'teamMembers',
    'operations',
    'transactions',
    'projects',
    'marketingItems',
    'partnerships',
    'documents',
    'workspaceItems',
  ];
  try {
    for (const colName of subCols) {
      await clearAllModuleData(uid, colName);
    }
    await seedDemoDataForUser(uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/reset`);
  }
}

export async function deleteRecordsBatch(
  uid: string,
  subCol: string,
  ids: string[],
  logModule?: string,
  logAction?: string,
): Promise<void> {
  if (ids.length === 0) return;
  const path = `users/${uid}/${subCol}`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < ids.length; i += chunkSize) {
      const chunk = ids.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, 'users', uid, subCol, id));
      }
      await batch.commit();
    }
    if (logModule && logAction) {
      await addActivityLog(uid, logModule, logAction);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllModuleData(
  uid: string,
  subCol: string,
  logModule?: string,
  logAction?: string,
): Promise<number> {
  const path = `users/${uid}/${subCol}`;
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, subCol), where('ownerUid', '==', uid)),
    );
    if (snap.empty) return 0;
    const chunkSize = 400;
    for (let i = 0; i < snap.docs.length; i += chunkSize) {
      const chunk = snap.docs.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    if (logModule && logAction) {
      await addActivityLog(uid, logModule, logAction);
    }
    return snap.docs.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllWorkspaceData(uid: string): Promise<void> {
  const subCols = [
    'businessRecords',
    'regions',
    'teamMembers',
    'operations',
    'transactions',
    'projects',
    'marketingItems',
    'partnerships',
    'documents',
    'workspaceItems',
    'activityLogs',
  ];
  try {
    for (const colName of subCols) {
      await clearAllModuleData(uid, colName);
    }
    await addActivityLog(
      uid,
      'Pengaturan Sistem',
      'Mengosongkan seluruh data workspace',
      'Seluruh data modul dan riwayat sebelumnya telah dihapus bersih.',
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/clearAll`);
  }
}

export async function restoreFromBackupPayload(uid: string, data: Partial<AppDataState>): Promise<void> {
  const subColMap: Array<{ key: keyof AppDataState; col: string; prefix: string }> = [
    { key: 'businessRecords', col: 'businessRecords', prefix: 'biz' },
    { key: 'regions', col: 'regions', prefix: 'reg' },
    { key: 'teamMembers', col: 'teamMembers', prefix: 'tim' },
    { key: 'operations', col: 'operations', prefix: 'ops' },
    { key: 'transactions', col: 'transactions', prefix: 'tx' },
    { key: 'projects', col: 'projects', prefix: 'prj' },
    { key: 'marketingItems', col: 'marketingItems', prefix: 'mkt' },
    { key: 'partnerships', col: 'partnerships', prefix: 'ptr' },
    { key: 'documents', col: 'documents', prefix: 'doc' },
    { key: 'workspaceItems', col: 'workspaceItems', prefix: 'wrk' },
  ];

  try {
    for (const entry of subColMap) {
      const items = data[entry.key];
      if (!Array.isArray(items)) continue;
      const existingSnap = await getDocs(
        query(collection(db, 'users', uid, entry.col), where('ownerUid', '==', uid)),
      );
      const delBatch = writeBatch(db);
      existingSnap.docs.forEach((d) => delBatch.delete(d.ref));
      if (!existingSnap.empty) await delBatch.commit();

      const addBatch = writeBatch(db);
      for (const rawItem of items) {
        const docId = makeId(entry.prefix);
        const clean = sanitizeData(rawItem as unknown as Record<string, unknown>);
        delete clean.createdAt;
        delete clean.updatedAt;
        addBatch.set(doc(db, 'users', uid, entry.col, docId), {
          ...clean,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      if (items.length > 0) await addBatch.commit();
    }

    await addActivityLog(uid, 'Pengaturan Sistem', 'Pemulihan Cadangan JSON', 'Seluruh data modul dipulihkan dari berkas cadangan.');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/restore`);
  }
}

export function subscribeWorkspace(
  uid: string,
  onUpdate: (partial: Partial<AppDataState>) => void,
): () => void {
  const unsubs: Array<() => void> = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          onUpdate({ founderUser: snap.data() as FounderUserDoc });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`),
    ),
  );

  const watchSubCol = <T>(
    colName: string,
    stateKey: keyof AppDataState,
  ) => {
    const path = `users/${uid}/${colName}`;
    const q = query(collection(db, 'users', uid, colName), where('ownerUid', '==', uid));
    unsubs.push(
      onSnapshot(
        q,
        (snap) => {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Record<string, unknown>),
          })) as unknown as T[];
          onUpdate({ [stateKey]: items } as Partial<AppDataState>);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, path),
      ),
    );
  };

  watchSubCol<BusinessRecord>('businessRecords', 'businessRecords');
  watchSubCol<RegionalBranch>('regions', 'regions');
  watchSubCol<TeamMember>('teamMembers', 'teamMembers');
  watchSubCol<OperationalOrder>('operations', 'operations');
  watchSubCol<FinancialTransaction>('transactions', 'transactions');
  watchSubCol<ProjectItem>('projects', 'projects');
  watchSubCol<MarketingItem>('marketingItems', 'marketingItems');
  watchSubCol<PartnershipItem>('partnerships', 'partnerships');
  watchSubCol<DocumentRecord>('documents', 'documents');
  watchSubCol<WorkspaceItem>('workspaceItems', 'workspaceItems');
  watchSubCol<ActivityLog>('activityLogs', 'activityLogs');

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function addRecord(
  uid: string,
  subCol: string,
  prefix: string,
  payload: Record<string, unknown>,
  logModule?: string,
  logAction?: string,
): Promise<string> {
  const id = makeId(prefix);
  const path = `users/${uid}/${subCol}/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, subCol, id), {
      ...sanitizeData(payload),
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (logModule && logAction) {
      await addActivityLog(uid, logModule, logAction);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRecord(
  uid: string,
  subCol: string,
  id: string,
  payload: Record<string, unknown>,
  logModule?: string,
  logAction?: string,
): Promise<void> {
  const path = `users/${uid}/${subCol}/${id}`;
  try {
    const clean = sanitizeData(payload);
    delete clean.ownerUid;
    delete clean.createdAt;
    await updateDoc(doc(db, 'users', uid, subCol, id), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    if (logModule && logAction) {
      await addActivityLog(uid, logModule, logAction);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRecord(
  uid: string,
  subCol: string,
  id: string,
  logModule?: string,
  logAction?: string,
): Promise<void> {
  const path = `users/${uid}/${subCol}/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, subCol, id));
    if (logModule && logAction) {
      await addActivityLog(uid, logModule, logAction);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateFounderUser(
  uid: string,
  payload: Record<string, unknown>,
  logAction?: string,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const clean = sanitizeData(payload);
    delete clean.ownerUid;
    delete clean.role;
    delete clean.createdAt;
    await updateDoc(doc(db, 'users', uid), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    if (logAction) {
      await addActivityLog(uid, 'Profil & Keamanan', logAction);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addActivityLog(
  uid: string,
  module: string,
  action: string,
  detail = '',
): Promise<void> {
  const id = makeId('log');
  const path = `users/${uid}/activityLogs/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'activityLogs', id), {
      ownerUid: uid,
      module: module.slice(0, 80),
      action: action.slice(0, 250),
      detail: detail.slice(0, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
