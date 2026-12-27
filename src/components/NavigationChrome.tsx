import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Database,
  FileSpreadsheet,
  Home,
  ListChecks,
  Moon,
  MoreVertical,
  PlusCircle,
  Sun,
} from 'lucide-react';
import type { AppScreen, NavTab } from '../types/application';

interface NavigationChromeProps {
  screen: AppScreen;
  activeTab: NavTab;
  hasSavedDraft: boolean;
  isDarkMode: boolean;
  totalCount: number;
  onSelectTab: (tab: NavTab) => void;
  onGoBack: () => void;
  onToggleTheme: () => void;
  onLoadSampleData: () => void;
}

const NAV_ITEMS: ReadonlyArray<{
  id: NavTab;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'progress', label: 'Progress', icon: ListChecks },
  { id: 'add', label: 'Add', icon: PlusCircle },
  { id: 'export', label: 'Export', icon: FileSpreadsheet },
];

function getScreenTitle(screen: AppScreen): string {
  switch (screen.tab) {
    case 'home':
      return 'ApplyTrack';
    case 'progress':
      return 'Progress';
    case 'add':
      return screen.editId ? 'Edit Application' : 'New Application';
    case 'export':
      return 'Export Excel';
    case 'detail':
      return 'Application Details';
  }
}

function useMenuDismiss(
  open: boolean,
  setOpen: (value: boolean) => void,
  ref: React.RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, setOpen, ref]);
}

export function DesktopNavigationRail({
  activeTab,
  hasSavedDraft,
  isDarkMode,
  totalCount,
  onSelectTab,
  onToggleTheme,
  onLoadSampleData,
}: Omit<NavigationChromeProps, 'screen' | 'onGoBack'>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useMenuDismiss(menuOpen, setMenuOpen, menuRef);

  return (
    <aside
      aria-label="Primary navigation"
      className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 md:left-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30"
    >
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200/80 dark:border-slate-800">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 dark:from-indigo-500 dark:to-violet-500 text-white shadow-sm flex items-center justify-center shrink-0">
          <Briefcase className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white leading-tight whitespace-nowrap">
            ApplyTrack
          </span>
          <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
            Local-first job tracker
          </span>
        </div>
      </div>

      {/* 4 Primary destinations */}
      <nav className="flex-1 px-3 py-4 space-y-1.5" aria-label="Main tabs">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const showDraftDot = item.id === 'add' && hasSavedDraft;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 shadow-[inset_3px_0_0_0_rgb(79,70,229)] dark:shadow-[inset_3px_0_0_0_rgb(129,140,248)]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="relative flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  {showDraftDot && (
                    <span
                      aria-label="Unfinished draft saved"
                      className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900"
                    />
                  )}
                </span>
                <span>{item.label}</span>
              </span>

              {item.id === 'progress' && totalCount > 0 && (
                <span className="text-xs font-mono tabular-nums px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {totalCount}
                </span>
              )}
              {showDraftDot && (
                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                  Draft
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom utilities: Theme toggle + Overflow Menu */}
      <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          {isDarkMode ? (
            <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-600" aria-hidden="true" />
          )}
          <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600"
          >
            <span className="flex items-center gap-3">
              <MoreVertical className="w-4 h-4" aria-hidden="true" />
              <span>Options</span>
            </span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 z-50"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onLoadSampleData();
                }}
                className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
              >
                <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>Load Sample Data</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

export function MobileTopBar({
  screen,
  isDarkMode,
  onGoBack,
  onToggleTheme,
  onLoadSampleData,
}: Pick<
  NavigationChromeProps,
  'screen' | 'isDarkMode' | 'onGoBack' | 'onToggleTheme' | 'onLoadSampleData'
>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useMenuDismiss(menuOpen, setMenuOpen, menuRef);

  const showBack = screen.tab === 'detail' || (screen.tab === 'add' && Boolean(screen.editId));

  return (
    <header className="md:hidden sticky top-0 z-30 pt-safe bg-white/92 dark:bg-slate-900/92 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
      <div className="h-14 px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {showBack ? (
            <button
              type="button"
              onClick={onGoBack}
              aria-label="Go back"
              className="min-w-[44px] min-h-[44px] -ml-1 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : (
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 dark:from-indigo-500 dark:to-violet-500 text-white flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4" aria-hidden="true" />
            </div>
          )}
          <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {getScreenTitle(screen)}
          </h1>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isDarkMode ? (
              <Sun className="w-5 h-5 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5 text-indigo-600" aria-hidden="true" />
            )}
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="More options"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MoreVertical className="w-5 h-5" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLoadSampleData();
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-left text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>Load Sample Data</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeTab,
  hasSavedDraft,
  onSelectTab,
}: Pick<NavigationChromeProps, 'activeTab' | 'hasSavedDraft' | 'onSelectTab'>) {
  return (
    <nav
      aria-label="Bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
    >
      <div className="grid grid-cols-4 h-16 max-w-lg mx-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const showDraftDot = item.id === 'add' && hasSavedDraft;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                isActive
                  ? 'text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span
                className={`relative px-4 py-1 rounded-full transition-colors ${
                  isActive ? 'bg-indigo-100/90 dark:bg-indigo-500/20' : ''
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                {showDraftDot && (
                  <span
                    aria-label="Unfinished draft saved"
                    className="absolute top-0.5 right-2.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900"
                  />
                )}
              </span>
              <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
