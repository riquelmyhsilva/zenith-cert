import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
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

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentTab,
  onNavigateSimulados,
  onNavigateRevisao,
  onNavigateTelemetria,
  reviewPendingCount,
}) => {
  const { user, isAdmin } = useAuth();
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

  const adminBadgeTestId =
    currentTab === 'simulados'
      ? 'admin-badge-hub'
      : currentTab === 'revisao'
      ? 'admin-badge-review'
      : 'admin-badge-analytics';

  return (
    <header className="h-14 bg-surface border-b border-border sticky top-0 z-40">
      <div className="max-w-[1080px] mx-auto h-full flex items-center justify-between px-4 md:px-6">
        {/* Left: Brand & Primary Navigation */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onNavigateSimulados}
            className="font-mono text-xs font-bold tracking-wider text-text-primary hover:opacity-80 transition-opacity cursor-pointer"
            data-testid="brand-logo"
          >
            ZENITH
          </button>

          {/* Primary Navigation Tabs */}
          <nav className="flex items-center gap-1 border-l border-border pl-4 font-mono text-xs">
            {/* 1. Simulados Tab */}
            {currentTab === 'simulados' ? (
              <span
                data-testid="nav-simulados-active"
                className="px-2.5 py-1 text-text-primary font-semibold select-none"
              >
                Simulados
              </span>
            ) : (
              <button
                type="button"
                onClick={onNavigateSimulados}
                data-testid={currentTab === 'revisao' ? 'nav-hub-btn' : 'return-to-hub-btn'}
                className="px-2.5 py-1 text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
              >
                Simulados
              </button>
            )}

            {/* 2. Caderno de Revisão Tab */}
            {currentTab === 'revisao' ? (
              <span
                data-testid="nav-revisao-active"
                className="px-2.5 py-1 text-text-primary font-semibold flex items-center gap-1.5 select-none"
              >
                <span>Caderno de Revisão</span>
                {displayPendingCount > 0 && (
                  <span
                    data-testid="review-pending-badge"
                    className="font-mono text-[10px] font-bold px-1.5 py-0.2 bg-review-tint text-review-text border border-review-text rounded-full"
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
                className="px-2.5 py-1 text-text-secondary hover:text-text-primary transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <span>Caderno de Revisão</span>
                {displayPendingCount > 0 && (
                  <span
                    data-testid="review-pending-badge"
                    className="font-mono text-[10px] font-bold px-1.5 py-0.2 bg-review-tint text-review-text border border-review-text rounded-full"
                  >
                    {displayPendingCount}
                  </span>
                )}
              </button>
            )}

            {/* 3. Telemetria Tab */}
            {currentTab === 'telemetria' ? (
              <span
                data-testid="nav-telemetria-active"
                className="px-2.5 py-1 text-text-primary font-semibold select-none"
              >
                Telemetria
              </span>
            ) : (
              <button
                type="button"
                onClick={onNavigateTelemetria}
                data-testid={currentTab === 'revisao' ? 'nav-analytics-btn' : 'nav-to-analytics-btn'}
                className="px-2.5 py-1 text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
              >
                Telemetria
              </button>
            )}
          </nav>
        </div>

        {/* Right: User Actions / Info */}
        <div className="flex items-center gap-3">
          {isAdmin && (
            <span
              data-testid={adminBadgeTestId}
              className="font-mono text-[10px] font-bold tracking-wider px-2 py-0.5 bg-surface-secondary border border-border-strong text-text-primary rounded-badge uppercase"
              title="Sessão de Administrador Ativa"
            >
              ADMIN
            </span>
          )}

          <span
            data-testid="user-display-name"
            className="font-mono text-xs text-text-secondary px-2.5 py-1 bg-surface-secondary border border-border rounded-badge"
          >
            {userName}
          </span>

          <button
            type="button"
            onClick={() => AuthService.logout()}
            data-testid="logout-btn"
            className="px-2.5 py-1 font-sans text-xs text-text-secondary border border-border rounded-badge hover:bg-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  );
};
