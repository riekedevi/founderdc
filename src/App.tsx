import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, testConnection } from './lib/firebase';
import { ensureFounderWorkspaceInitialized, subscribeWorkspace } from './lib/firestoreRepo';
import type { AppDataState, NavModuleId } from './types/dampingcare';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen, PinLockScreen } from './components/LoginScreen';
import { Layout } from './components/Layout';
import { OfflineIndicator } from './components/PWAComponents';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { DashboardPage } from './pages/DashboardPage';
import { FounderProfilePage } from './pages/FounderProfilePage';
import { BusinessPage } from './pages/BusinessPage';
import { RegionalPage } from './pages/RegionalPage';
import { TeamPage } from './pages/TeamPage';
import { OperationsPage } from './pages/OperationsPage';
import { FinancePage } from './pages/FinancePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { MarketingPage } from './pages/MarketingPage';
import { PartnershipsPage } from './pages/PartnershipsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { CalendarPage } from './pages/CalendarPage';
import { PersonalWorkspacePage } from './pages/PersonalWorkspacePage';
import { EvaluationPage } from './pages/EvaluationPage';
import { SettingsPage } from './pages/SettingsPage';

const INITIAL_STATE: AppDataState = {
  founderUser: null,
  businessRecords: [],
  regions: [],
  teamMembers: [],
  operations: [],
  transactions: [],
  projects: [],
  marketingItems: [],
  partnerships: [],
  documents: [],
  workspaceItems: [],
  activityLogs: [],
};

function FounderSpaceApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [activeNav, setActiveNav] = useState<NavModuleId>('dashboard');
  const [selectedRegion, setSelectedRegion] = useState('Solo');
  const [state, setState] = useState<AppDataState>(INITIAL_STATE);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setState(INITIAL_STATE);
        setWorkspaceReady(false);
        setLocked(false);
        return;
      }
      try {
        await ensureFounderWorkspaceInitialized(nextUser);
        setWorkspaceReady(true);
      } catch (err) {
        console.error(err);
        notify('error', 'Gagal menyiapkan database Founder. Silakan muat ulang.');
      }
    });
    return () => unsub();
  }, [notify]);

  useEffect(() => {
    if (!user || !workspaceReady) return;
    const unsub = subscribeWorkspace(user.uid, (partial) => {
      setState((prev) => ({ ...prev, ...partial }));
    });
    return () => unsub();
  }, [user, workspaceReady]);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Pengguna belum masuk.');
    return auth.currentUser.getIdToken();
  }, []);

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white border border-[#e6eff7] rounded-2xl px-6 py-4 text-xs font-bold text-[#4a90c4]">
          Memuat Pusat Kendali Founder Dampingcare Space...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginScreen onAuthError={(msg) => notify('error', msg)} />
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  if (!workspaceReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white border border-[#f5cee0] rounded-2xl px-6 py-5 text-center space-y-2">
          <div className="text-sm font-extrabold text-[#1f2937]">
            Menyiapkan Ruang Kerja Founder Dampingcare
          </div>
          <p className="text-xs text-[#64748b]">
            Menyinkronkan tujuh wilayah dan database persisten Anda...
          </p>
        </div>
      </div>
    );
  }

  const founderName =
    state.founderUser?.founderProfile?.fullName ||
    state.founderUser?.displayName ||
    user.displayName ||
    'Founder Dampingcare';

  if (locked && state.founderUser?.appPinHash) {
    return (
      <PinLockScreen
        founderName={founderName}
        storedHash={state.founderUser.appPinHash}
        idTokenGetter={getIdToken}
        onUnlocked={() => setLocked(false)}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <>
      <Layout
        activeId={activeNav}
        onSelect={setActiveNav}
        founderName={founderName}
        founderPhoto={state.founderUser?.founderProfile?.photoUrl}
        hasPinLock={Boolean(state.founderUser?.appPinHash)}
        onLockScreen={() => setLocked(true)}
        onSignOut={handleSignOut}
      >
        {activeNav === 'dashboard' && (
          <DashboardPage
            state={state}
            onNavigate={setActiveNav}
            onSelectRegion={setSelectedRegion}
          />
        )}
        {activeNav === 'profil' && (
          <FounderProfilePage
            uid={user.uid}
            founderUser={state.founderUser}
            notify={notify}
          />
        )}
        {activeNav === 'bisnis' && (
          <BusinessPage
            uid={user.uid}
            records={state.businessRecords}
            documents={state.documents}
            notify={notify}
          />
        )}
        {activeNav === 'regional' && (
          <RegionalPage
            uid={user.uid}
            regions={state.regions}
            teamMembers={state.teamMembers}
            selectedRegionName={selectedRegion}
            onSelectRegionName={setSelectedRegion}
            notify={notify}
          />
        )}
        {activeNav === 'tim' && (
          <TeamPage uid={user.uid} members={state.teamMembers} notify={notify} />
        )}
        {activeNav === 'operasional' && (
          <OperationsPage
            uid={user.uid}
            operations={state.operations}
            notify={notify}
          />
        )}
        {activeNav === 'keuangan' && (
          <FinancePage
            uid={user.uid}
            transactions={state.transactions}
            notify={notify}
          />
        )}
        {activeNav === 'proyek' && (
          <ProjectsPage
            uid={user.uid}
            projects={state.projects}
            documents={state.documents}
            notify={notify}
          />
        )}
        {activeNav === 'pemasaran' && (
          <MarketingPage
            uid={user.uid}
            items={state.marketingItems}
            notify={notify}
          />
        )}
        {activeNav === 'kemitraan' && (
          <PartnershipsPage
            uid={user.uid}
            partnerships={state.partnerships}
            documents={state.documents}
            notify={notify}
          />
        )}
        {activeNav === 'analitik' && <AnalyticsPage state={state} notify={notify} />}
        {activeNav === 'asisten_ai' && (
          <AiAssistantPage
            uid={user.uid}
            state={state}
            idTokenGetter={getIdToken}
            notify={notify}
          />
        )}
        {activeNav === 'dokumen' && (
          <DocumentsPage
            uid={user.uid}
            documents={state.documents}
            notify={notify}
          />
        )}
        {activeNav === 'agenda' && (
          <CalendarPage uid={user.uid} state={state} notify={notify} />
        )}
        {activeNav === 'catatan' && (
          <PersonalWorkspacePage
            uid={user.uid}
            items={state.workspaceItems}
            notify={notify}
          />
        )}
        {activeNav === 'evaluasi' && (
          <EvaluationPage uid={user.uid} state={state} notify={notify} />
        )}
        {activeNav === 'pengaturan' && (
          <SettingsPage
            uid={user.uid}
            state={state}
            idTokenGetter={getIdToken}
            onLockNow={() => setLocked(true)}
            onSignOut={handleSignOut}
            notify={notify}
          />
        )}
      </Layout>
      <ToastContainer toasts={toasts} />
      <OfflineIndicator />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FounderSpaceApp />
    </ErrorBoundary>
  );
}
