import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ApplicationFormValues,
  ApplicationRecord,
  ApplicationStatus,
  AppScreen,
  FilterState,
  NavTab,
  PrimaryFilter,
  SnackbarMessage,
  ThemePreference,
} from '../types/application';
import {
  bulkUpsertApplications,
  clearSavedDraft,
  deleteApplicationById,
  getAllApplications,
  loadSavedDraft,
  loadThemePreference,
  persistDraft,
  persistThemePreference,
  upsertApplication,
} from '../data/db';
import {
  buildDuplicateKey,
  computeDashboardStats,
  createApplicationRecord,
  createDefaultFilterState,
  createEmptyFormValues,
  filterAndSortApplications,
  generateSampleApplications,
  getRecentApplications,
  hasDraftContent,
} from '../utils/applicationLogic';

export type DraftSaveStatus = 'idle' | 'saving' | 'saved';

function isSameScreen(a: AppScreen, b: AppScreen): boolean {
  if (a.tab !== b.tab) return false;
  if (a.tab === 'detail' && b.tab === 'detail') {
    return a.applicationId === b.applicationId;
  }
  if (a.tab === 'add' && b.tab === 'add') {
    return a.editId === b.editId;
  }
  return true;
}

export function useApplyTrack() {
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [screen, setScreen] = useState<AppScreen>({ tab: 'home' });
  const navStackRef = useRef<AppScreen[]>([{ tab: 'home' }]);
  const lastHomeBackPressRef = useRef<number>(0);

  const [filters, setFilters] = useState<FilterState>(() => createDefaultFilterState());

  // Theme state (follows system by default)
  const [themePreference, setThemePreference] = useState<ThemePreference>(() =>
    typeof window !== 'undefined' ? loadThemePreference() : 'system',
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  // Draft state for new application form
  const initialDraft = useMemo(() => (typeof window !== 'undefined' ? loadSavedDraft() : null), []);
  const [draftValues, setDraftValues] = useState<ApplicationFormValues>(() =>
    initialDraft ? { ...createEmptyFormValues(), ...initialDraft.values } : createEmptyFormValues(),
  );
  const [draftSaveStatus, setDraftSaveStatus] = useState<DraftSaveStatus>(() =>
    initialDraft && hasDraftContent(initialDraft.values) ? 'saved' : 'idle',
  );
  const draftValuesRef = useRef<ApplicationFormValues>(draftValues);
  const draftTimerRef = useRef<number | null>(null);

  // Snackbar state
  const [snackbar, setSnackbar] = useState<SnackbarMessage | null>(null);
  const snackbarTimerRef = useRef<number | null>(null);

  const showSnackbar = useCallback(
    (text: string, options?: { actionLabel?: string; onAction?: () => void; durationMs?: number }) => {
      if (snackbarTimerRef.current !== null) {
        window.clearTimeout(snackbarTimerRef.current);
      }
      const id = String(Date.now());
      setSnackbar({
        id,
        text,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      });
      snackbarTimerRef.current = window.setTimeout(() => {
        setSnackbar((current) => (current?.id === id ? null : current));
      }, options?.durationMs ?? 4500);
    },
    [],
  );

  const dismissSnackbar = useCallback(() => {
    if (snackbarTimerRef.current !== null) {
      window.clearTimeout(snackbarTimerRef.current);
      snackbarTimerRef.current = null;
    }
    setSnackbar(null);
  }, []);

  // Clear pending timers on unmount
  useEffect(() => {
    return () => {
      if (snackbarTimerRef.current !== null) {
        window.clearTimeout(snackbarTimerRef.current);
      }
      if (draftTimerRef.current !== null) {
        window.clearTimeout(draftTimerRef.current);
      }
    };
  }, []);

  // Load applications from IndexedDB on mount
  useEffect(() => {
    let active = true;
    getAllApplications()
      .then((records) => {
        if (!active) return;
        setApplications(records);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync system theme listener & document class
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isDarkMode =
    themePreference === 'dark' || (themePreference === 'system' && systemPrefersDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const toggleTheme = useCallback(() => {
    setThemePreference((prev) => {
      const currentlyDark = prev === 'dark' || (prev === 'system' && systemPrefersDark);
      const next: ThemePreference = currentlyDark ? 'light' : 'dark';
      persistThemePreference(next);
      return next;
    });
  }, [systemPrefersDark]);

  // Flush draft immediately to DataStore (localStorage)
  const flushDraftNow = useCallback((overrideValues?: ApplicationFormValues) => {
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    const target = overrideValues ?? draftValuesRef.current;
    if (hasDraftContent(target)) {
      persistDraft({ values: target, updatedAt: new Date().toISOString() });
      setDraftSaveStatus('saved');
    } else {
      clearSavedDraft();
      setDraftSaveStatus('idle');
    }
  }, []);

  // Update draft form values with 300ms debounced persistence
  const updateDraftValues = useCallback((updater: (prev: ApplicationFormValues) => ApplicationFormValues) => {
    setDraftValues((prev) => {
      const next = updater(prev);
      draftValuesRef.current = next;
      setDraftSaveStatus(hasDraftContent(next) ? 'saving' : 'idle');

      if (draftTimerRef.current !== null) {
        window.clearTimeout(draftTimerRef.current);
      }
      draftTimerRef.current = window.setTimeout(() => {
        if (hasDraftContent(draftValuesRef.current)) {
          persistDraft({
            values: draftValuesRef.current,
            updatedAt: new Date().toISOString(),
          });
          setDraftSaveStatus('saved');
        } else {
          clearSavedDraft();
          setDraftSaveStatus('idle');
        }
        draftTimerRef.current = null;
      }, 300);

      return next;
    });
  }, []);

  const clearDraft = useCallback(() => {
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    const empty = createEmptyFormValues();
    draftValuesRef.current = empty;
    setDraftValues(empty);
    clearSavedDraft();
    setDraftSaveStatus('idle');
    showSnackbar('Draft cleared.');
  }, [showSnackbar]);

  // Lifecycle pause / stop immediate flush (visibilitychange, pagehide, beforeunload)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushDraftNow();
      }
    };
    const handleUnload = () => {
      flushDraftNow();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [flushDraftNow]);

  // Browser History API & System Back integration
  useEffect(() => {
    // Seed initial history state so popstate carries screen metadata
    window.history.replaceState({ applyTrackScreen: { tab: 'home' } }, '');

    const handlePopState = (event: PopStateEvent) => {
      // Flush draft silently when leaving Add via system back
      flushDraftNow();

      const stateScreen = event.state?.applyTrackScreen as AppScreen | undefined;
      if (stateScreen) {
        setScreen(stateScreen);
        // Keep internal stack synchronized
        const stack = navStackRef.current;
        if (stack.length > 1 && isSameScreen(stack[stack.length - 2], stateScreen)) {
          navStackRef.current = stack.slice(0, -1);
        } else {
          navStackRef.current = [...stack, stateScreen];
        }
      } else {
        setScreen({ tab: 'home' });
        navStackRef.current = [{ tab: 'home' }];
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [flushDraftNow]);

  const navigateTo = useCallback(
    (nextScreen: AppScreen) => {
      // Immediately preserve draft when leaving Add screen
      if (screen.tab === 'add' && !screen.editId && nextScreen.tab !== 'add') {
        flushDraftNow();
      }
      if (isSameScreen(screen, nextScreen)) return;

      navStackRef.current = [...navStackRef.current, nextScreen];
      setScreen(nextScreen);
      try {
        window.history.pushState({ applyTrackScreen: nextScreen }, '');
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [flushDraftNow, screen],
  );

  const navigateTab = useCallback(
    (tab: NavTab) => {
      if (tab === 'add') {
        navigateTo({ tab: 'add' });
      } else {
        navigateTo({ tab });
      }
    },
    [navigateTo],
  );

  const openProgressWithFilter = useCallback(
    (primaryFilter: PrimaryFilter) => {
      setFilters((prev) => ({
        ...prev,
        primaryFilter,
      }));
      navigateTo({ tab: 'progress' });
    },
    [navigateTo],
  );

  const goBack = useCallback(() => {
    if (screen.tab === 'add' && !screen.editId) {
      flushDraftNow();
    }

    const stack = navStackRef.current;
    if (stack.length > 1) {
      const previous = stack[stack.length - 2];
      navStackRef.current = stack.slice(0, -1);
      setScreen(previous);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    if (screen.tab !== 'home') {
      navStackRef.current = [{ tab: 'home' }];
      setScreen({ tab: 'home' });
      return;
    }

    // On Home screen: double-back exit prompt
    const now = Date.now();
    if (now - lastHomeBackPressRef.current < 2500) {
      showSnackbar('You are on the Home screen.');
      lastHomeBackPressRef.current = 0;
    } else {
      lastHomeBackPressRef.current = now;
      showSnackbar('Press back again to exit.', { durationMs: 2500 });
    }
  }, [flushDraftNow, screen, showSnackbar]);

  // CRUD actions
  const saveApplication = useCallback(
    async (values: ApplicationFormValues, editId?: string): Promise<boolean> => {
      if (isSaving) return false;
      setIsSaving(true);
      try {
        const existing = editId ? applications.find((item) => item.id === editId) : undefined;
        const record = createApplicationRecord(values, existing);
        await upsertApplication(record);

        setApplications((prev) => {
          const without = prev.filter((item) => item.id !== record.id);
          return [record, ...without];
        });

        if (!editId) {
          if (draftTimerRef.current !== null) {
            window.clearTimeout(draftTimerRef.current);
            draftTimerRef.current = null;
          }
          const empty = createEmptyFormValues();
          draftValuesRef.current = empty;
          setDraftValues(empty);
          clearSavedDraft();
          setDraftSaveStatus('idle');
          showSnackbar(`Saved application for ${record.companyName}.`);
          navigateTo({ tab: 'progress' });
        } else {
          showSnackbar(`Updated ${record.companyName}.`);
          navigateTo({ tab: 'detail', applicationId: record.id });
        }

        return true;
      } catch {
        showSnackbar('Could not save application. Please try again.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [applications, isSaving, navigateTo, showSnackbar],
  );

  const quickUpdateStatus = useCallback(
    async (id: string, nextStatus: ApplicationStatus) => {
      const target = applications.find((item) => item.id === id);
      if (!target || target.status === nextStatus) return;

      const updated: ApplicationRecord = {
        ...target,
        status: nextStatus,
        lastUpdated: new Date().toISOString(),
      };
      try {
        await upsertApplication(updated);
        setApplications((prev) => prev.map((item) => (item.id === id ? updated : item)));
        showSnackbar(`Status updated to ${nextStatus}.`);
      } catch {
        showSnackbar('Could not update status. Please try again.');
      }
    },
    [applications, showSnackbar],
  );

  const importApplications = useCallback(
    async (records: readonly ApplicationFormValues[]): Promise<{ added: number; skipped: number }> => {
      if (records.length === 0) {
        return { added: 0, skipped: 0 };
      }

      const existingKeys = new Set(
        applications.map((item) =>
          buildDuplicateKey(item.companyName, item.roleTitle, item.dateApplied),
        ),
      );

      const newRecords: ApplicationRecord[] = [];
      let skipped = 0;

      for (const values of records) {
        const key = buildDuplicateKey(values.companyName, values.roleTitle, values.dateApplied);
        if (existingKeys.has(key)) {
          skipped += 1;
          continue;
        }
        existingKeys.add(key);
        newRecords.push(createApplicationRecord(values));
      }

      if (newRecords.length > 0) {
        await bulkUpsertApplications(newRecords);
        setApplications((prev) => [...newRecords, ...prev]);
      }

      return { added: newRecords.length, skipped };
    },
    [applications],
  );

  const deleteApplication = useCallback(
    async (id: string) => {
      const target = applications.find((item) => item.id === id);
      if (!target) return;

      try {
        await deleteApplicationById(id);
      } catch {
        showSnackbar('Could not delete application. Please try again.');
        return;
      }

      setApplications((prev) => prev.filter((item) => item.id !== id));

      // Leave detail screen back to progress
      if (screen.tab === 'detail' && screen.applicationId === id) {
        navStackRef.current = [{ tab: 'home' }, { tab: 'progress' }];
        setScreen({ tab: 'progress' });
      }

      showSnackbar(`Deleted ${target.companyName} application.`, {
        actionLabel: 'Undo',
        durationMs: 6000,
        onAction: async () => {
          try {
            await upsertApplication(target);
            setApplications((prev) => {
              if (prev.some((item) => item.id === target.id)) return prev;
              return [target, ...prev];
            });
            showSnackbar(`Restored ${target.companyName}.`);
          } catch {
            showSnackbar('Could not restore application.');
          }
        },
      });
    },
    [applications, screen, showSnackbar],
  );

  const loadSampleData = useCallback(async () => {
    try {
      const samples = generateSampleApplications();
      await bulkUpsertApplications(samples);
      const all = await getAllApplications();
      setApplications(all);
      showSnackbar(`Loaded ${samples.length} sample applications.`);
    } catch {
      showSnackbar('Could not load sample data. Please try again.');
    }
  }, [showSnackbar]);

  // Derived view models
  const stats = useMemo(() => computeDashboardStats(applications), [applications]);
  const recentApplications = useMemo(() => getRecentApplications(applications, 5), [applications]);
  const filteredApplications = useMemo(
    () => filterAndSortApplications(applications, filters),
    [applications, filters],
  );
  const hasSavedDraft = useMemo(() => hasDraftContent(draftValues), [draftValues]);

  const activeNavTab: NavTab =
    screen.tab === 'detail' ? 'progress' : screen.tab;

  const selectedApplication = useMemo(() => {
    if (screen.tab === 'detail') {
      return applications.find((item) => item.id === screen.applicationId) ?? null;
    }
    if (screen.tab === 'add' && screen.editId) {
      return applications.find((item) => item.id === screen.editId) ?? null;
    }
    return null;
  }, [applications, screen]);

  return {
    applications,
    isLoading,
    isSaving,
    screen,
    activeNavTab,
    selectedApplication,
    stats,
    recentApplications,
    filteredApplications,
    filters,
    setFilters,
    resetFilters: () => setFilters(createDefaultFilterState()),
    draftValues,
    hasSavedDraft,
    draftSaveStatus,
    updateDraftValues,
    clearDraft,
    flushDraftNow,
    isDarkMode,
    themePreference,
    toggleTheme,
    snackbar,
    showSnackbar,
    dismissSnackbar,
    navigateTo,
    navigateTab,
    openProgressWithFilter,
    goBack,
    saveApplication,
    importApplications,
    quickUpdateStatus,
    deleteApplication,
    loadSampleData,
  };
}
