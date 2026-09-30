import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AppHeader } from '../components/layout/AppHeader';
import * as useAuthHook from '../hooks/useAuth';
import { AuthService } from '../lib/auth';

describe('AppHeader Component — Persistent Standardized Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(useAuthHook, 'useAuth').mockReturnValue({
      user: { uid: 'u123', email: 'cloud.engineer@zenith.com', displayName: 'Alexandre' } as any,
      isAdmin: false,
      loading: false,
      isAuthenticated: true,
    });
    vi.spyOn(AuthService, 'logout').mockImplementation(vi.fn());
  });

  it('renders clean brand identity "ZENITH" without section suffixes (/ REVISÃO, / TELEMETRIA)', () => {
    const onNavigateSimulados = vi.fn();
    const { container } = render(
      <AppHeader
        currentTab="revisao"
        onNavigateSimulados={onNavigateSimulados}
      />
    );

    const brandBtn = screen.getByTestId('brand-logo');
    expect(brandBtn).toHaveTextContent('ZENITH');
    expect(brandBtn).not.toHaveTextContent('REVISÃO');
    expect(brandBtn).not.toHaveTextContent('TELEMETRIA');
    expect(brandBtn).not.toHaveTextContent('/');

    fireEvent.click(brandBtn);
    expect(onNavigateSimulados).toHaveBeenCalledTimes(1);
  });

  it('maintains exact 3-item persistent primary navigation order in all states', () => {
    const { rerender } = render(<AppHeader currentTab="simulados" />);
    expect(screen.getByText('Simulados')).toBeInTheDocument();
    expect(screen.getByText('Caderno de Revisão')).toBeInTheDocument();
    expect(screen.getByText('Telemetria')).toBeInTheDocument();

    rerender(<AppHeader currentTab="revisao" />);
    expect(screen.getByText('Simulados')).toBeInTheDocument();
    expect(screen.getByText('Caderno de Revisão')).toBeInTheDocument();
    expect(screen.getByText('Telemetria')).toBeInTheDocument();

    rerender(<AppHeader currentTab="telemetria" />);
    expect(screen.getByText('Simulados')).toBeInTheDocument();
    expect(screen.getByText('Caderno de Revisão')).toBeInTheDocument();
    expect(screen.getByText('Telemetria')).toBeInTheDocument();
  });

  it('applies typographic contrast to active tab without any border-bottom or underline', () => {
    render(<AppHeader currentTab="simulados" />);

    const activeTab = screen.getByTestId('nav-simulados-active');
    expect(activeTab).toHaveClass('text-text-primary');
    expect(activeTab).toHaveClass('font-semibold');
    expect(activeTab.className).not.toContain('border-b');
    expect(activeTab.className).not.toContain('underline');

    const inactiveRevisao = screen.getByTestId('nav-to-review-btn');
    expect(inactiveRevisao).toHaveClass('text-text-secondary');
    expect(inactiveRevisao.className).not.toContain('border-b');

    const inactiveTelemetria = screen.getByTestId('nav-to-analytics-btn');
    expect(inactiveTelemetria).toHaveClass('text-text-secondary');
    expect(inactiveTelemetria.className).not.toContain('border-b');
  });

  it('triggers seamless navigation between tabs without secondary back buttons', () => {
    const onNavigateSimulados = vi.fn();
    const onNavigateRevisao = vi.fn();
    const onNavigateTelemetria = vi.fn();

    const { rerender } = render(
      <AppHeader
        currentTab="simulados"
        onNavigateSimulados={onNavigateSimulados}
        onNavigateRevisao={onNavigateRevisao}
        onNavigateTelemetria={onNavigateTelemetria}
      />
    );

    // From Simulados -> Click Caderno de Revisão
    fireEvent.click(screen.getByTestId('nav-to-review-btn'));
    expect(onNavigateRevisao).toHaveBeenCalledTimes(1);

    // From Simulados -> Click Telemetria
    fireEvent.click(screen.getByTestId('nav-to-analytics-btn'));
    expect(onNavigateTelemetria).toHaveBeenCalledTimes(1);

    // Switch to Telemetria view
    rerender(
      <AppHeader
        currentTab="telemetria"
        onNavigateSimulados={onNavigateSimulados}
        onNavigateRevisao={onNavigateRevisao}
        onNavigateTelemetria={onNavigateTelemetria}
      />
    );

    // Active Telemetria tab
    expect(screen.getByTestId('nav-telemetria-active')).toBeInTheDocument();
    // From Telemetria -> Click Simulados
    fireEvent.click(screen.getByRole('button', { name: 'Simulados' }));
    expect(onNavigateSimulados).toHaveBeenCalledTimes(1);

    // From Telemetria -> Click Caderno de Revisão
    fireEvent.click(screen.getByRole('button', { name: /caderno de revisão/i }));
    expect(onNavigateRevisao).toHaveBeenCalledTimes(2);
  });

  it('displays pending count badge on Caderno de Revisão only when count > 0', () => {
    const { rerender } = render(
      <AppHeader currentTab="simulados" reviewPendingCount={0} />
    );
    expect(screen.queryByTestId('review-pending-badge')).not.toBeInTheDocument();

    rerender(
      <AppHeader currentTab="simulados" reviewPendingCount={5} />
    );
    const badge = screen.getByTestId('review-pending-badge');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent('5');
  });

  it('renders user utilities correctly including ADMIN badge and logout trigger', () => {
    vi.spyOn(useAuthHook, 'useAuth').mockReturnValue({
      user: { uid: 'u123', email: 'admin@zenith.com', displayName: 'Admin User' } as any,
      isAdmin: true,
      loading: false,
      isAuthenticated: true,
    });

    render(<AppHeader currentTab="simulados" />);

    expect(screen.getByText('ADMIN')).toBeInTheDocument();
    expect(screen.getByTestId('user-display-name')).toHaveTextContent('Admin User');

    const logoutBtn = screen.getByTestId('logout-btn');
    fireEvent.click(logoutBtn);
    expect(AuthService.logout).toHaveBeenCalledTimes(1);
  });
});
