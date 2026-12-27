import { useEffect, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { X } from 'lucide-react';
import { useApplyTrack } from './hooks/useApplyTrack';
import { ExtensionToolbar } from './components/ExtensionToolbar';
import {
  DesktopNavigationRail,
  MobileBottomNav,
  MobileTopBar,
} from './components/NavigationChrome';
import { HomeView } from './components/HomeView';
import { ProgressView } from './components/ProgressView';
import { DataEntryView } from './components/DataEntryView';
import { ExportView } from './components/ExportView';
import { ApplicationDetailView } from './components/ApplicationDetailView';
import { normalizeUrl } from './utils/applicationLogic';
import type { ParsedJob } from './utils/aiParser';

export default function App() {
  const vm = useApplyTrack();

  // Left-edge swipe-back gesture support
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (touch.clientX <= 28) {
        swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const start = swipeStartRef.current;
      swipeStartRef.current = null;
      if (!start || e.changedTouches.length !== 1) return;
      const end = e.changedTouches[0];
      const dx = end.clientX - start.x;
      const dy = Math.abs(end.clientY - start.y);
      if (dx >= 72 && dy < 60) {
        vm.goBack();
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [vm.goBack]);

  // Android hardware back button & system back gesture support
  useEffect(() => {
    let cancelled = false;
    let removeHandle: (() => void) | null = null;

    CapacitorApp.addListener('backButton', () => {
      if (vm.screen.tab !== 'home') {
        vm.goBack();
      } else {
        CapacitorApp.exitApp();
      }
    })
      .then((handle) => {
        if (cancelled) {
          handle.remove();
        } else {
          removeHandle = () => handle.remove();
        }
      })
      .catch(() => {
        // Ignore when running outside native Capacitor shell
      });

    return () => {
      cancelled = true;
      removeHandle?.();
    };
  }, [vm.screen.tab, vm.goBack]);

  const handleCaptureComplete = (parsed: ParsedJob) => {
    vm.updateDraftValues((prev) => ({
      ...prev,
      companyName: parsed.company || prev.companyName,
      roleTitle: parsed.role || prev.roleTitle,
      location: parsed.location || prev.location,
      workMode: parsed.workMode || prev.workMode,
      h1bSponsorship: parsed.h1bSponsorship || prev.h1bSponsorship,
      compensation: parsed.compensation || prev.compensation,
      resumeVersion: parsed.resumeVersion || prev.resumeVersion,
      jobUrl: parsed.jobUrl ? normalizeUrl(parsed.jobUrl) : prev.jobUrl,
      notes: parsed.notes
        ? prev.notes
          ? `${prev.notes}\n${parsed.notes}`
          : parsed.notes
        : prev.notes,
    }));
    vm.navigateTab('add');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Desktop Left Navigation Rail */}
      <DesktopNavigationRail
        activeTab={vm.activeNavTab}
        hasSavedDraft={vm.hasSavedDraft}
        isDarkMode={vm.isDarkMode}
        totalCount={vm.applications.length}
        onSelectTab={vm.navigateTab}
        onToggleTheme={vm.toggleTheme}
        onLoadSampleData={vm.loadSampleData}
      />

      {/* Mobile Compact Top App Bar */}
      <MobileTopBar
        screen={vm.screen}
        isDarkMode={vm.isDarkMode}
        onGoBack={vm.goBack}
        onToggleTheme={vm.toggleTheme}
        onLoadSampleData={vm.loadSampleData}
      />

      {/* Main Content Area */}
      <main className="md:pl-64 pb-28 md:pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
          <ExtensionToolbar
            applications={vm.applications}
            onCaptureComplete={handleCaptureComplete}
            onStatusUpdate={vm.quickUpdateStatus}
            onShowMessage={(msg) => vm.showSnackbar(msg)}
          />

          {vm.screen.tab === 'home' && (
            <HomeView
              stats={vm.stats}
              applications={vm.applications}
              recentApplications={vm.recentApplications}
              hasSavedDraft={vm.hasSavedDraft}
              isLoading={vm.isLoading}
              isDarkMode={vm.isDarkMode}
              onStatClick={vm.openProgressWithFilter}
              onOpenProgress={() => vm.navigateTab('progress')}
              onOpenAdd={() => vm.navigateTab('add')}
              onOpenExport={() => vm.navigateTab('export')}
              onOpenDetail={(id) => vm.navigateTo({ tab: 'detail', applicationId: id })}
              onToggleTheme={vm.toggleTheme}
            />
          )}

          {vm.screen.tab === 'progress' && (
            <ProgressView
              applications={vm.applications}
              filteredApplications={vm.filteredApplications}
              filters={vm.filters}
              isLoading={vm.isLoading}
              onChangeFilters={vm.setFilters}
              onResetFilters={vm.resetFilters}
              onOpenDetail={(id) => vm.navigateTo({ tab: 'detail', applicationId: id })}
              onOpenAdd={() => vm.navigateTab('add')}
            />
          )}

          {vm.screen.tab === 'add' && (
            <DataEntryView
              existingApplications={vm.applications}
              editingRecord={vm.screen.editId ? vm.selectedApplication : null}
              draftValues={vm.draftValues}
              draftSaveStatus={vm.draftSaveStatus}
              hasSavedDraft={vm.hasSavedDraft}
              isSaving={vm.isSaving}
              onUpdateDraft={vm.updateDraftValues}
              onClearDraft={vm.clearDraft}
              onSave={vm.saveApplication}
              onCancelEdit={vm.goBack}
            />
          )}

          {vm.screen.tab === 'export' && (
            <ExportView
              applications={vm.applications}
              onLoadSampleData={vm.loadSampleData}
              onShowMessage={(msg) => vm.showSnackbar(msg)}
              onOpenAdd={() => vm.navigateTab('add')}
              onImportApplications={vm.importApplications}
            />
          )}

          {vm.screen.tab === 'detail' && (
            <ApplicationDetailView
              application={vm.selectedApplication}
              onBack={vm.goBack}
              onEdit={(id) => vm.navigateTo({ tab: 'add', editId: id })}
              onDelete={vm.deleteApplication}
              onQuickUpdateStatus={vm.quickUpdateStatus}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={vm.activeNavTab}
        hasSavedDraft={vm.hasSavedDraft}
        onSelectTab={vm.navigateTab}
      />

      {/* Material 3 Snackbar (with optional Undo action) */}
      {vm.snackbar && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-safe-snackbar md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 flex justify-center md:justify-end pointer-events-none"
        >
          <div className="pointer-events-auto w-full sm:w-auto min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xl flex items-center justify-between gap-4 text-sm font-medium">
            <span>{vm.snackbar.text}</span>
            <div className="flex items-center gap-2 shrink-0">
              {vm.snackbar.actionLabel && vm.snackbar.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    const fn = vm.snackbar?.onAction;
                    vm.dismissSnackbar();
                    fn?.();
                  }}
                  className="px-2.5 py-1 rounded-lg font-bold text-indigo-300 dark:text-indigo-700 hover:bg-white/10 dark:hover:bg-slate-200 transition-colors"
                >
                  {vm.snackbar.actionLabel}
                </button>
              )}
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={vm.dismissSnackbar}
                className="p-1 rounded-lg text-slate-400 dark:text-slate-600 hover:text-white dark:hover:text-slate-900"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
