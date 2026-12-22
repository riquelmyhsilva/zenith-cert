import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { AuthService } from '../../lib/auth';
import { fetchUserReviewItems } from '../../lib/reviewService';

export type PrimaryTab = 'simulados' | 'revisao' | 'telemetria';

export interface AppHeaderProps {
  currentTab: PrimaryTab;
  onNavigateSimulados?: () => void;
  onNavigateRevisao?: () => void;
  onNavigateTelemetria?: () => void;
  reviewPendingCount?: number;
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentTab,
  onNavigateSimulados,
  onNavigateRevisao,
  onNavigateTelemetria,
  reviewPendingCount,
}) => {
  const { user, isAdmin } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [internalPendingCount, setInternalPendingCount] = useState<number>(0);

  useEffect(() => {
    if (reviewPendingCount === undefined && user?.uid) {
      let isMounted = true;
      fetchUserReviewItems(user.uid)
        .then((items) => {
          if (isMounted) {
            const pending = items.filter((i) => i.status === 'pending').length;
            setInternalPendingCount(pending);
          }
        })
        .catch((e) => console.warn('[AppHeader] Could not load review count:', e));
      return () => {
        isMounted = false;
      };
    }
  }, [user?.uid, reviewPendingCount]);

  const displayPendingCount = reviewPendingCount ?? internalPendingCount;
  const userName = user?.displayName || user?.email?.split('@')[0] || 'Usuário';
  const userInitials = getUserInitials(userName);

  const adminBadgeTestId =
    currentTab === 'simulados'
      ? 'admin-badge-hub'
      : currentTab === 'revisao'
      ? 'admin-badge-review'
      : 'admin-badge-analytics';

  const activeTabClass =
    'h-full inline-flex items-center font-sans text-sm font-semibold text-primary-text border-b-2 border-primary-text px-1 select-none whitespace-nowrap';
  const inactiveTabClass =
    'h-full inline-flex items-center font-sans text-sm font-medium text-text-secondary hover:text-text-primary border-b-2 border-transparent px-1 transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text';

  return (
    <header className="h-16 bg-surface border-b border-outline sticky top-0 z-40">
      <div className="relative max-w-7xl mx-auto h-full flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-4">
        {/* Left: Pure Wordmark */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNavigateSimulados}
            className="font-display text-[20px] leading-none tracking-[-0.025em] whitespace-nowrap cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text focus-visible:ring-offset-2 focus-visible:ring-offset-surface rounded-sm"
            data-testid="brand-logo"
          >
            <span className="font-bold text-text-primary">Zenith</span>{' '}
            <span className="font-normal text-text-secondary">Cert</span>
          </button>
        </div>

        {/* Center: Primary Navigation Tabs (only real connected routes) */}
        <nav
          className="h-full flex items-center gap-5 sm:gap-7 md:absolute md:left-1/2 md:-translate-x-1/2"
          aria-label="Navegação principal"
        >
          {/* 1. Início Tab */}
          {currentTab === 'simulados' ? (
            <span data-testid="nav-simulados-active" className={activeTabClass}>
              Início
            </span>
          ) : (
            <button
              type="button"
              onClick={onNavigateSimulados}
              data-testid={currentTab === 'revisao' ? 'nav-hub-btn' : 'return-to-hub-btn'}
              className={inactiveTabClass}
            >
              Início
            </button>
          )}

          {/* 2. Revisão Tab */}
          {currentTab === 'revisao' ? (
            <span
              data-testid="nav-revisao-active"
              className={`${activeTabClass} gap-1.5`}
            >
              <span>Revisão</span>
              {displayPendingCount > 0 && (
                <span
                  data-testid="review-pending-badge"
                  className="font-mono text-[10px] font-semibold px-1.5 py-0.5 leading-none bg-warning-container text-warning-on-container border border-warning/40 rounded-full tabular-nums"
                >
                  {displayPendingCount}
                </span>
              )}
            </span>
          ) : (
            <button
              type="button"
              onClick={onNavigateRevisao}
              data-testid={currentTab === 'telemetria' ? 'analytics-to-review-btn' : 'nav-to-review-btn'}
              className={`${inactiveTabClass} gap-1.5`}
            >
              <span>Revisão</span>
              {displayPendingCount > 0 && (
                <span
                  data-testid="review-pending-badge"
                  className="font-mono text-[10px] font-semibold px-1.5 py-0.5 leading-none bg-warning-container text-warning-on-container border border-warning/40 rounded-full tabular-nums"
                >
                  {displayPendingCount}
                </span>
              )}
            </button>
          )}

          {/* 3. Estatísticas Tab */}
          {currentTab === 'telemetria' ? (
            <span data-testid="nav-telemetria-active" className={activeTabClass}>
              Estatísticas
            </span>
          ) : (
            <button
              type="button"
              onClick={onNavigateTelemetria}
              data-testid={currentTab === 'revisao' ? 'nav-analytics-btn' : 'nav-to-analytics-btn'}
              className={inactiveTabClass}
            >
              Estatísticas
            </button>
          )}
        </nav>

        {/* Right: Theme Toggle & User Pill */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {isAdmin && (
            <span
              data-testid={adminBadgeTestId}
              className="hidden sm:inline-flex font-mono text-[10px] font-medium tracking-wider px-1.5 py-0.5 bg-surface text-text-secondary border border-solid border-outline rounded-badge uppercase"
              title="Sessão de Administrador Ativa"
            >
              ADMIN
            </span>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            data-testid="theme-toggle-btn"
            aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo noturno'}
            title={isDark ? 'Ativar modo claro' : 'Ativar modo noturno'}
            className="w-8 h-8 inline-flex items-center justify-center rounded-badge bg-transparent text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
          >
            {isDark ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>

          <span
            data-testid="user-display-name"
            className="hidden sm:inline-flex items-center gap-2 font-sans text-xs font-medium text-text-primary pl-1.5 pr-3 py-1 bg-surface border border-outline rounded-full max-w-[180px]"
          >
            <span
              className="w-6 h-6 rounded-full bg-surface-subtle text-text-primary inline-flex items-center justify-center font-sans text-[10px] font-semibold shrink-0"
              aria-hidden="true"
            >
              {userInitials}
            </span>
            <span className="truncate">{userName}</span>
          </span>

          <button
            type="button"
            onClick={() => AuthService.logout()}
            data-testid="logout-btn"
            className="px-2 py-1 font-sans text-xs font-medium text-text-secondary bg-transparent hover:text-text-primary hover:bg-surface-subtle rounded-badge transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  );
};
