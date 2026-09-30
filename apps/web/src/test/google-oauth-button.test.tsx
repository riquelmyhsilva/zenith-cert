import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthScreen } from '../screens/AuthScreen';
import { GoogleIcon } from '../components/ui/GoogleIcon';
import { AuthService } from '../lib/auth';

vi.mock('../lib/auth', () => ({
  AuthService: {
    checkEmailMethods: vi.fn(),
    loginWithEmail: vi.fn(),
    registerWithEmail: vi.fn(),
    loginWithGoogle: vi.fn(),
    sendPasswordReset: vi.fn(),
    mapFirebaseError: vi.fn((err: any) => err?.message || 'Erro mockado'),
  },
}));

describe('Google OAuth Button & Brand Identity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GoogleIcon component', () => {
    it('renders vector SVG with Google official 4-color brand fills', () => {
      const { container } = render(<GoogleIcon size={18} />);
      const svg = screen.getByTestId('google-icon');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('viewBox', '0 0 24 24');

      const paths = container.querySelectorAll('path');
      expect(paths.length).toBe(4);

      const fills = Array.from(paths).map((p) => p.getAttribute('fill')?.toUpperCase());
      expect(fills).toContain('#4285F4'); // Blue
      expect(fills).toContain('#34A853'); // Green
      expect(fills).toContain('#FBBC05'); // Yellow
      expect(fills).toContain('#EA4335'); // Red
    });

    it('has accessibility attributes (aria-hidden and not focusable)', () => {
      render(<GoogleIcon />);
      const svg = screen.getByTestId('google-icon');
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('focusable', 'false');
    });
  });

  describe('AuthScreen OAuth Google Button Integration', () => {
    it('renders concise label "Google" under "ou continue com" section instead of long text', () => {
      render(<AuthScreen />);

      // Section separator check
      expect(screen.getByText('ou continue com')).toBeInTheDocument();

      // Concise Google button
      const googleButton = screen.getByRole('button', { name: /Google/i });
      expect(googleButton).toBeInTheDocument();
      expect(googleButton).toHaveTextContent('Google');
      // Should NOT have redundant long text
      expect(screen.queryByText('Entrar com conta Google')).toBeNull();
      expect(screen.queryByText('Entrar com o Google')).toBeNull();

      // Icon should be present inside the button
      const icon = googleButton.querySelector('[data-testid="google-icon"]');
      expect(icon).not.toBeNull();
    });

    it('triggers AuthService.loginWithGoogle when clicked', async () => {
      (AuthService.loginWithGoogle as any).mockResolvedValueOnce({ uid: 'user-google-123' });
      render(<AuthScreen />);

      const googleButton = screen.getByRole('button', { name: /Google/i });
      fireEvent.click(googleButton);

      await waitFor(() => {
        expect(AuthService.loginWithGoogle).toHaveBeenCalledTimes(1);
      });
    });

    it('handles Google authentication errors gracefully', async () => {
      (AuthService.loginWithGoogle as any).mockRejectedValueOnce({
        code: 'auth/popup-closed-by-user',
        message: 'Popup fechado pelo usuário.',
      });
      (AuthService.mapFirebaseError as any).mockReturnValueOnce('Popup fechado pelo usuário.');

      render(<AuthScreen />);

      const googleButton = screen.getByRole('button', { name: /Google/i });
      fireEvent.click(googleButton);

      await waitFor(() => {
        expect(screen.getByText('Popup fechado pelo usuário.')).toBeInTheDocument();
      });
    });

    it('displays standardized Google button in google-only auth step', async () => {
      (AuthService.checkEmailMethods as any).mockResolvedValueOnce(['google.com']);

      render(<AuthScreen />);

      const emailInput = screen.getByLabelText(/E-mail/i);
      const submitButton = screen.getByRole('button', { name: 'Continuar' });

      fireEvent.change(emailInput, { target: { value: 'user@gmail.com' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(
          screen.getByText('Esta conta está associada ao login do Google. Prossiga com o botão abaixo.')
        ).toBeInTheDocument();
      });

      const googleOnlyBtn = screen.getByRole('button', { name: 'Google' });
      expect(googleOnlyBtn).toBeInTheDocument();
      expect(googleOnlyBtn.querySelector('[data-testid="google-icon"]')).not.toBeNull();
    });
  });
});
