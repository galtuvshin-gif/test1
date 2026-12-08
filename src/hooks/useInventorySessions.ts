import React, { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { DEFAULT_INVENTORY_DATA } from '../data/defaultReportData';
import {
  InventoryPeriodType,
  InventoryReportData,
  InventorySession,
} from '../types/inventory';
import { StaffDirectoryProfile } from '../types/access';
import { recordActivityNotification } from '../services/accessRegistry';
import {
  applyCloudPatchToReportData,
  ensureWorkspaceSessionDoc,
  subscribeActiveWorkspaceSync,
  subscribeWorkspaceSessionsList,
  syncWorkspaceSessionChanges,
  toSafeDocId,
} from '../services/workspaceSync';
import { describeInventoryDataDiff } from '../utils/activityDiff';
import {
  createNewSession,
  hydrateReportData,
  loadSavedSessions,
  persistSessions,
} from '../utils/storageSessions';

interface UseInventorySessionsParams {
  authUser: User | null;
  ownProfile: StaffDirectoryProfile | null;
  hasAcceptedNotice: boolean;
  canSyncCloud: boolean;
}

function formatSavedTimeLabel(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function useInventorySessions({
  authUser,
  ownProfile,
  hasAcceptedNotice,
  canSyncCloud,
}: UseInventorySessionsParams) {
  const [{ sessions: initialSessions, activeId: initialActiveId }] = useState(() =>
    loadSavedSessions()
  );

  const [sessions, setSessions] = useState<InventorySession[]>(initialSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(initialActiveId);
  const [storageWarning, setStorageWarning] = useState<boolean>(false);
  const [lastSavedLabel, setLastSavedLabel] = useState<string>('Хадгалсан');
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'error'
  >('idle');
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const data = activeSession.data;

  const hasMountedRef = useRef<boolean>(false);
  const latestSessionsRef = useRef<InventorySession[]>(sessions);
  const latestActiveIdRef = useRef<string>(activeSessionId);
  const persistTimerRef = useRef<number | null>(null);
  const backupTimerRef = useRef<number | null>(null);
  const diffBaselineRef = useRef<InventoryReportData>(data);
  const latestDataRef = useRef<InventoryReportData>(data);
  const diffTimerRef = useRef<number | null>(null);

  const cloudBaselineBySessionRef = useRef<Map<string, InventoryReportData>>(
    new Map()
  );
  const cloudPushTimerRef = useRef<number | null>(null);

  latestSessionsRef.current = sessions;
  latestActiveIdRef.current = activeSessionId;

  const showBackupToast = useCallback((msg: string) => {
    if (backupTimerRef.current) {
      window.clearTimeout(backupTimerRef.current);
    }
    setBackupMessage(msg);
    backupTimerRef.current = window.setTimeout(() => {
      setBackupMessage(null);
      backupTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    diffBaselineRef.current = activeSession.data;
    latestDataRef.current = activeSession.data;
    if (diffTimerRef.current) {
      window.clearTimeout(diffTimerRef.current);
      diffTimerRef.current = null;
    }
    if (cloudPushTimerRef.current) {
      window.clearTimeout(cloudPushTimerRef.current);
      cloudPushTimerRef.current = null;
    }
  }, [activeSessionId]);

  const flushPersistNow = useCallback(() => {
    if (persistTimerRef.current) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    const ok = persistSessions(
      latestSessionsRef.current,
      latestActiveIdRef.current
    );
    setStorageWarning(!ok);
    return ok;
  }, []);

  // Debounced auto-persist (avoids synchronous JSON.stringify on every keystroke)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (persistTimerRef.current) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      const ok = persistSessions(sessions, activeSessionId);
      setStorageWarning(!ok);
      persistTimerRef.current = null;
    }, 450);

    return () => {
      if (persistTimerRef.current) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
    };
  }, [sessions, activeSessionId]);

  // Flush pending localStorage writes and clear timers on page exit/unmount
  useEffect(() => {
    const handlePageHide = () => {
      persistSessions(latestSessionsRef.current, latestActiveIdRef.current);
    };
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      if (persistTimerRef.current) {
        window.clearTimeout(persistTimerRef.current);
        persistSessions(latestSessionsRef.current, latestActiveIdRef.current);
      }
      if (diffTimerRef.current) {
        window.clearTimeout(diffTimerRef.current);
      }
      if (cloudPushTimerRef.current) {
        window.clearTimeout(cloudPushTimerRef.current);
      }
      if (backupTimerRef.current) {
        window.clearTimeout(backupTimerRef.current);
      }
    };
  }, []);

  // Real-time subscription: cloud workspace sessions list (across devices)
  useEffect(() => {
    if (!authUser || !hasAcceptedNotice || !canSyncCloud) {
      setCloudSyncStatus('idle');
      return;
    }
    setCloudSyncStatus('synced');

    const unsub = subscribeWorkspaceSessionsList(
      (cloudMetas) => {
        if (cloudMetas.length === 0) return;
        setSessions((prev) => {
          const prevBySafeId = new Map<string, InventorySession>();
          for (const s of prev) {
            prevBySafeId.set(toSafeDocId(s.id), s);
          }

          let changed = false;
          const next = [...prev];

          for (const meta of cloudMetas) {
            const safeId = toSafeDocId(meta.sessionId);
            const existing = prevBySafeId.get(safeId);
            if (!existing) {
              const baseSeed: Partial<InventoryReportData> =
                safeId === 'session-2026-annual'
                  ? meta.rawData
                  : {
                      ...meta.rawData,
                      variances: meta.rawData.variances ?? [],
                      transfers: [],
                      writeOffAssets: [],
                      acceptanceActs: [],
                    };
              const hydrated = hydrateReportData(baseSeed);
              next.push({
                id: meta.sessionId,
                name: meta.name,
                periodType: meta.periodType,
                year: meta.year,
                updatedAt: meta.updatedAtIso,
                data: hydrated,
              });
              changed = true;
            } else if (
              existing.name !== meta.name ||
              existing.periodType !== meta.periodType ||
              existing.year !== meta.year
            ) {
              const idx = next.findIndex((s) => toSafeDocId(s.id) === safeId);
              if (idx >= 0) {
                next[idx] = {
                  ...next[idx],
                  name: meta.name,
                  periodType: meta.periodType,
                  year: meta.year,
                };
                changed = true;
              }
            }
          }

          return changed ? next : prev;
        });
      },
      () => setCloudSyncStatus('error')
    );

    return () => unsub();
  }, [authUser, hasAcceptedNotice, canSyncCloud]);

  // Real-time subscription: active session metadata + subcollections (receivingActs, transfers, writeOffs, assetUpdates)
  useEffect(() => {
    if (!authUser || !hasAcceptedNotice || !canSyncCloud || !activeSessionId) return;

    const safeSessionId = toSafeDocId(activeSessionId);
    const unsub = subscribeActiveWorkspaceSync(
      safeSessionId,
      (patch) => {
        const hasRemoteContent =
          Boolean(patch.sessionMeta) ||
          patch.receivingActsDocs.length > 0 ||
          patch.transfersDocs.length > 0 ||
          patch.writeOffsDocs.length > 0 ||
          patch.assetUpdatesDocs.length > 0;

        if (!hasRemoteContent) {
          // Ensure baseline is initialized against current local session
          const current = latestSessionsRef.current.find(
            (s) => toSafeDocId(s.id) === safeSessionId
          );
          if (current && !cloudBaselineBySessionRef.current.has(safeSessionId)) {
            cloudBaselineBySessionRef.current.set(safeSessionId, current.data);
          }
          setCloudSyncStatus('synced');
          return;
        }

        setSessions((prev) =>
          prev.map((s) => {
            if (toSafeDocId(s.id) !== safeSessionId) return s;
            const baseForMerge =
              safeSessionId === 'session-2026-annual'
                ? hydrateReportData({ ...s.data })
                : s.data;
            const merged = applyCloudPatchToReportData(baseForMerge, patch);
            cloudBaselineBySessionRef.current.set(safeSessionId, merged);
            if (toSafeDocId(latestActiveIdRef.current) === safeSessionId) {
              diffBaselineRef.current = merged;
              latestDataRef.current = merged;
            }
            return {
              ...s,
              name: patch.sessionMeta?.name || s.name,
              periodType: patch.sessionMeta?.periodType || s.periodType,
              year: patch.sessionMeta?.year || s.year,
              updatedAt: patch.sessionMeta?.updatedAtIso || s.updatedAt,
              data: merged,
            };
          })
        );
        setLastSavedLabel(`Үүл: ${formatSavedTimeLabel()}`);
        setCloudSyncStatus('synced');
      },
      () => setCloudSyncStatus('error')
    );

    return () => unsub();
  }, [authUser, hasAcceptedNotice, canSyncCloud, activeSessionId]);

  const pushSessionDeltaToCloud = useCallback(
    async (
      sessionObj: InventorySession,
      nextData: InventoryReportData,
      forceSessionDoc = false
    ) => {
      if (!authUser || !hasAcceptedNotice || !canSyncCloud) return;
      const safeId = toSafeDocId(sessionObj.id);
      const prevBaseline =
        cloudBaselineBySessionRef.current.get(safeId) ||
        (safeId === 'session-2026-annual' ? DEFAULT_INVENTORY_DATA : null);

      setCloudSyncStatus('syncing');
      try {
        const pushed = await syncWorkspaceSessionChanges({
          user: authUser,
          session: sessionObj,
          prevData: prevBaseline,
          nextData,
          forceSessionDoc,
        });
        cloudBaselineBySessionRef.current.set(safeId, nextData);
        setCloudSyncStatus('synced');
        if (pushed) {
          setLastSavedLabel(`Үүл: ${formatSavedTimeLabel()}`);
        }
      } catch (err) {
        console.error('Cloud workspace sync failed:', err);
        setCloudSyncStatus('error');
      }
    },
    [authUser, hasAcceptedNotice, canSyncCloud]
  );

  const flushDiffNotifications = useCallback(
    (nextData: InventoryReportData) => {
      if (!authUser) return;
      const baseline = diffBaselineRef.current;
      const diffs = describeInventoryDataDiff(baseline, nextData);
      diffBaselineRef.current = nextData;
      diffs.slice(0, 3).forEach((ev) => {
        void recordActivityNotification({
          user: authUser,
          profile: ownProfile,
          module: ev.module,
          action: ev.action,
          summary: ev.summary,
          details: ev.details,
          sessionName: activeSession.name,
        }).catch((err) => {
          console.error('Activity log error:', err);
        });
      });
    },
    [authUser, ownProfile, activeSession.name]
  );

  const updateCurrentData = useCallback(
    (nextData: InventoryReportData) => {
      const now = new Date();
      latestDataRef.current = nextData;

      const updatedSessionSnapshot: InventorySession = {
        ...activeSession,
        updatedAt: now.toISOString(),
        data: nextData,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId ? updatedSessionSnapshot : s
        )
      );
      setLastSavedLabel(`Хадгалагдлаа ${formatSavedTimeLabel(now)}`);

      // Immediate flush on structural item additions/deletions; debounce inline field typing
      const baseline = diffBaselineRef.current;
      const structuralChanged =
        (baseline.acceptanceActs?.length || 0) !==
          (nextData.acceptanceActs?.length || 0) ||
        baseline.transfers.length !== nextData.transfers.length ||
        baseline.writeOffAssets.length !== nextData.writeOffAssets.length ||
        baseline.variances.length !== nextData.variances.length ||
        baseline.departments.length !== nextData.departments.length ||
        (baseline.masterAssets?.length || 0) !==
          (nextData.masterAssets?.length || 0);

      if (diffTimerRef.current) {
        window.clearTimeout(diffTimerRef.current);
        diffTimerRef.current = null;
      }

      if (structuralChanged) {
        flushDiffNotifications(nextData);
      } else {
        diffTimerRef.current = window.setTimeout(() => {
          flushDiffNotifications(latestDataRef.current);
          diffTimerRef.current = null;
        }, 1300);
      }

      if (cloudPushTimerRef.current) {
        window.clearTimeout(cloudPushTimerRef.current);
        cloudPushTimerRef.current = null;
      }

      if (authUser && hasAcceptedNotice && canSyncCloud) {
        if (structuralChanged) {
          void pushSessionDeltaToCloud(updatedSessionSnapshot, nextData);
        } else {
          cloudPushTimerRef.current = window.setTimeout(() => {
            const currentSess =
              latestSessionsRef.current.find((s) => s.id === activeSessionId) ||
              updatedSessionSnapshot;
            void pushSessionDeltaToCloud(currentSess, latestDataRef.current);
            cloudPushTimerRef.current = null;
          }, 950);
        }
      }
    },
    [
      activeSession,
      activeSessionId,
      authUser,
      hasAcceptedNotice,
      canSyncCloud,
      flushDiffNotifications,
      pushSessionDeltaToCloud,
    ]
  );

  const handleManualSave = useCallback(() => {
    const ok = flushPersistNow();
    const timeLabel = formatSavedTimeLabel();
    setLastSavedLabel(ok ? `Хадгаллаа ${timeLabel}` : 'Санах ой дүүрсэн');
    if (diffTimerRef.current) {
      window.clearTimeout(diffTimerRef.current);
      diffTimerRef.current = null;
    }
    if (cloudPushTimerRef.current) {
      window.clearTimeout(cloudPushTimerRef.current);
      cloudPushTimerRef.current = null;
    }
    flushDiffNotifications(latestDataRef.current);
    const currentSess =
      latestSessionsRef.current.find((s) => s.id === latestActiveIdRef.current) ||
      activeSession;
    if (authUser && hasAcceptedNotice && canSyncCloud) {
      void pushSessionDeltaToCloud(currentSess, latestDataRef.current, true);
    }
  }, [
    flushPersistNow,
    flushDiffNotifications,
    activeSession,
    authUser,
    hasAcceptedNotice,
    canSyncCloud,
    pushSessionDeltaToCloud,
  ]);

  const createSession = useCallback(
    (params: {
      name: string;
      periodType: InventoryPeriodType;
      year: string;
      startCleanLists: boolean;
    }) => {
      const created = createNewSession({
        name: params.name || `${params.year} оны ${params.periodType}`,
        periodType: params.periodType,
        year: params.year || '2026',
        baseData: data,
        startCleanLists: params.startCleanLists,
      });
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
      if (authUser) {
        if (hasAcceptedNotice && canSyncCloud) {
          void ensureWorkspaceSessionDoc({ user: authUser, session: created })
            .then(() => {
              const emptySeed: InventoryReportData = {
                ...created.data,
                acceptanceActs: [],
                transfers: [],
                writeOffAssets: [],
              };
              cloudBaselineBySessionRef.current.set(
                toSafeDocId(created.id),
                emptySeed
              );
              if (!params.startCleanLists) {
                return pushSessionDeltaToCloud(created, created.data, true);
              }
              return undefined;
            })
            .catch((err) => {
              console.error('Create cloud session error:', err);
              setCloudSyncStatus('error');
            });
        }
        void recordActivityNotification({
          user: authUser,
          profile: ownProfile,
          module: 'Систем',
          action: 'session',
          summary: `Шинэ тооллогын үе үүсгэсэн: ${created.name}`,
          details: `${created.periodType} · ${created.year} он`,
          sessionName: created.name,
        }).catch((err) => console.error('Activity log error:', err));
      }
    },
    [authUser, ownProfile, hasAcceptedNotice, canSyncCloud, data, pushSessionDeltaToCloud]
  );

  const deleteCurrentSession = useCallback(() => {
    if (sessions.length <= 1) return;
    const deletedName = activeSession.name;
    const remaining = sessions.filter((s) => s.id !== activeSessionId);
    setSessions(remaining);
    setActiveSessionId(remaining[0].id);
    if (authUser) {
      void recordActivityNotification({
        user: authUser,
        profile: ownProfile,
        module: 'Систем',
        action: 'delete',
        summary: `Тооллогын үе устгасан: ${deletedName}`,
        sessionName: deletedName,
      }).catch((err) => console.error('Activity log error:', err));
    }
  }, [sessions, activeSession.name, activeSessionId, authUser, ownProfile]);

  const handleDownloadJsonBackup = useCallback(() => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        activeSessionId,
        sessions,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DMP_Undsen_Horongo_Backup_${activeSession.year}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showBackupToast('Бүх бүртгэлийн нөөц файл (.json) татагдлаа.');
    } catch {
      showBackupToast('Файл татахад алдаа гарлаа.');
    }
  }, [activeSessionId, sessions, activeSession.year, showBackupToast]);

  const handleImportJsonBackup = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        showBackupToast('Файлын хэмжээ 10MB-аас их байна.');
        return;
      }
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as {
          sessions?: InventorySession[];
          activeSessionId?: string;
        };
        if (
          parsed &&
          typeof parsed === 'object' &&
          Array.isArray(parsed.sessions) &&
          parsed.sessions.length > 0 &&
          parsed.sessions.length <= 50
        ) {
          const hydrated = parsed.sessions
            .filter(
              (s): s is InventorySession =>
                Boolean(s && typeof s.id === 'string' && typeof s.name === 'string')
            )
            .map((s) => ({
              ...s,
              data: hydrateReportData(s.data),
            }));
          if (hydrated.length === 0) {
            showBackupToast('Буруу загвартай файл байна.');
            return;
          }
          setSessions(hydrated);
          const nextId = hydrated.some((s) => s.id === parsed.activeSessionId)
            ? (parsed.activeSessionId as string)
            : hydrated[0].id;
          setActiveSessionId(nextId);
          showBackupToast('Нөөц файлаас өгөгдөл амжилттай сэргээгдлээ.');
          if (authUser) {
            if (hasAcceptedNotice && canSyncCloud) {
              const target = hydrated.find((s) => s.id === nextId) || hydrated[0];
              void pushSessionDeltaToCloud(target, target.data, true);
            }
            void recordActivityNotification({
              user: authUser,
              profile: ownProfile,
              module: 'Систем',
              action: 'session',
              summary: 'JSON нөөц файлаас өгөгдөл сэргээсэн',
              details: `${hydrated.length} бүртгэлийн үе ачаалагдсан`,
            }).catch((err) => console.error('Activity log error:', err));
          }
        } else {
          showBackupToast('Буруу загвартай файл байна.');
        }
      } catch {
        showBackupToast('Файл уншихад алдаа гарлаа.');
      }
    },
    [authUser, ownProfile, hasAcceptedNotice, canSyncCloud, showBackupToast, pushSessionDeltaToCloud]
  );

  const handleResetData = useCallback(() => {
    updateCurrentData(DEFAULT_INVENTORY_DATA);
  }, [updateCurrentData]);

  return {
    sessions,
    activeSessionId,
    setActiveSessionId,
    activeSession,
    data,
    storageWarning,
    lastSavedLabel,
    cloudSyncStatus,
    backupMessage,
    updateCurrentData,
    handleManualSave,
    createSession,
    deleteCurrentSession,
    handleDownloadJsonBackup,
    handleImportJsonBackup,
    handleResetData,
  };
}
