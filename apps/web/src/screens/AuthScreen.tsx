import React, { useState } from 'react';
import { AuthService } from '../lib/auth';
import { GoogleIcon } from '../components/ui/GoogleIcon';

type AuthStep = 'email' | 'password' | 'google-only' | 'register' | 'verification-sent';

export const AuthScreen: React.FC = () => {
  const [step, setStep] = useState<AuthStep>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ message: string; type: 'error' | 'success' | 'warning' } | null>(null);

  const clearAlert = () => setAlert(null);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlert();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAlert({ message: 'Por favor, insira um endereço de e-mail válido.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      const methods = await AuthService.checkEmailMethods(cleanEmail);
      if (methods.includes('google.com') && !methods.includes('password')) {
        setStep('google-only');
      } else {
        setStep('password');
      }
    } catch {
      setStep('password');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlert();
    if (!password) {
      setAlert({ message: 'Por favor, informe sua senha.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      await AuthService.loginWithEmail(email, password);
    } catch (err: any) {
      if (err?.code === 'auth/user-not-found') {
        setStep('register');
        setAlert({ message: 'Conta não encontrada. Crie uma senha para se cadastrar.', type: 'warning' });
      } else {
        setAlert({ message: AuthService.mapFirebaseError(err), type: 'error' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlert();
    if (password.length < 6) {
      setAlert({ message: 'A senha deve conter no mínimo 6 caracteres.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      await AuthService.registerWithEmail(email, password);
      setStep('verification-sent');
    } catch (err: any) {
      setAlert({ message: AuthService.mapFirebaseError(err), type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    clearAlert();
    setLoading(true);
    try {
      await AuthService.loginWithGoogle();
    } catch (err: any) {
      setAlert({ message: AuthService.mapFirebaseError(err), type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!email) {
      setAlert({ message: 'Informe seu e-mail para recuperar a senha.', type: 'error' });
      return;
    }
    try {
      await AuthService.sendPasswordReset(email);
      setAlert({ message: `Link de redefinição enviado para ${email}.`, type: 'success' });
    } catch (err: any) {
      setAlert({ message: AuthService.mapFirebaseError(err), type: 'error' });
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-bg">
      <div className="w-full max-w-[420px] bg-surface border border-border rounded-card p-8 shadow-none">
        
        {/* Feedback Alert */}
        {alert && (
          <div
            className={`p-3 mb-4 rounded-card text-xs font-medium flex items-center gap-2 ${
              alert.type === 'error'
                ? 'bg-incorrect-tint text-incorrect-text border border-incorrect-text'
                : alert.type === 'success'
                ? 'bg-correct-tint text-correct-text border border-correct-text'
                : 'bg-review-tint text-review-text border border-review-text'
            }`}
          >
            <span>{alert.message}</span>
          </div>
        )}

        {/* Header */}
        <header className="mb-6">
          <h1 className="font-sans text-xl font-semibold text-text-primary mb-1">
            {step === 'register' ? 'Criar sua conta' : 'Acesse sua conta'}
          </h1>
          <p className="font-sans text-sm text-text-secondary">
            {step === 'register'
              ? 'Defina uma senha para começar seus estudos'
              : 'Informe seu e-mail para continuar no Zenith Cert'}
          </p>
        </header>

        {/* Step: Email */}
        {step === 'email' && (
          <div>
            <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="email-input" className="font-sans text-xs font-semibold text-text-secondary">
                  E-mail
                </label>
                <input
                  id="email-input"
                  type="email"
                  required
                  placeholder="nome@exemplo.com"
                  value={email}
                  onChange={(e) => {
                    clearAlert();
                    setEmail(e.target.value);
                  }}
                  className="p-3 font-sans text-sm bg-surface border border-border rounded-card outline-none focus:border-border-strong"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-text-primary text-bg font-sans text-sm font-medium rounded-card hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {loading ? 'Aguarde...' : 'Continuar'}
              </button>
            </form>

            <div className="my-5 flex items-center text-center font-mono text-xs text-text-tertiary uppercase">
              <span className="flex-1 border-b border-border" />
              <span className="px-3">ou continue com</span>
              <span className="flex-1 border-b border-border" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-2.5 bg-surface border border-border font-sans text-sm font-medium text-text-primary rounded-card hover:bg-surface-secondary active:bg-surface-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-primary transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <GoogleIcon className="w-[18px] h-[18px] shrink-0" size={18} />
              <span>Google</span>
            </button>
          </div>
        )}

        {/* Step: Password Login */}
        {step === 'password' && (
          <div>
            <div className="flex items-center justify-between p-2.5 mb-4 bg-surface-secondary border border-border rounded-card">
              <span className="font-mono text-xs text-text-primary truncate">{email}</span>
              <button
                type="button"
                onClick={() => setStep('email')}
                className="text-xs text-text-secondary underline"
              >
                Alterar
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="pass-input" className="font-sans text-xs font-semibold text-text-secondary">
                    Senha
                  </label>
                  <a href="#" onClick={handleForgotPassword} className="text-xs text-text-secondary underline">
                    Esqueceu a senha?
                  </a>
                </div>
                <div className="relative flex items-center">
                  <input
                    id="pass-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => {
                      clearAlert();
                      setPassword(e.target.value);
                    }}
                    className="w-full p-3 font-sans text-sm bg-surface border border-border rounded-card outline-none focus:border-border-strong pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 text-text-tertiary hover:text-text-primary text-xs"
                  >
                    {showPassword ? 'Ocultar' : 'Ver'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-text-primary text-bg font-sans text-sm font-medium rounded-card hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {loading ? 'Entrando...' : 'Entrar'}
              </button>
            </form>

            <div className="flex flex-col gap-2.5 mt-6 text-center">
              <button
                type="button"
                onClick={() => setStep('register')}
                className="text-xs text-text-secondary underline"
              >
                Primeira vez aqui? Criar nova conta
              </button>
              <button
                type="button"
                onClick={() => setStep('email')}
                className="text-xs text-text-tertiary hover:text-text-primary"
              >
                ← Voltar
              </button>
            </div>
          </div>
        )}

        {/* Step: Google Only */}
        {step === 'google-only' && (
          <div className="flex flex-col gap-4">
            <div className="p-3 bg-surface-secondary border-l-2 border-border-strong text-xs text-text-secondary leading-relaxed">
              Esta conta está associada ao login do Google. Prossiga com o botão abaixo.
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-3 bg-surface border border-border font-sans text-sm font-medium text-text-primary rounded-card hover:bg-surface-secondary active:bg-surface-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-primary transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <GoogleIcon className="w-[18px] h-[18px] shrink-0" size={18} />
              <span>Google</span>
            </button>

            <button
              type="button"
              onClick={() => setStep('email')}
              className="text-xs text-text-tertiary hover:text-text-primary text-center mt-2"
            >
              ← Usar outro e-mail
            </button>
          </div>
        )}

        {/* Step: Register */}
        {step === 'register' && (
          <div>
            <div className="flex items-center justify-between p-2.5 mb-4 bg-surface-secondary border border-border rounded-card">
              <span className="font-mono text-xs text-text-primary truncate">{email}</span>
              <button
                type="button"
                onClick={() => setStep('email')}
                className="text-xs text-text-secondary underline"
              >
                Alterar
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-pass" className="font-sans text-xs font-semibold text-text-secondary">
                  Crie uma senha de acesso
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  placeholder="Mínimo de 6 caracteres"
                  value={password}
                  onChange={(e) => {
                    clearAlert();
                    setPassword(e.target.value);
                  }}
                  className="p-3 font-sans text-sm bg-surface border border-border rounded-card outline-none focus:border-border-strong"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-text-primary text-bg font-sans text-sm font-medium rounded-card hover:opacity-90 disabled:opacity-50"
              >
                {loading ? 'Cadastrando...' : 'Criar conta e ativar'}
              </button>
            </form>

            <div className="flex flex-col gap-2.5 mt-6 text-center">
              <button
                type="button"
                onClick={() => setStep('password')}
                className="text-xs text-text-secondary underline"
              >
                Já possui conta? Fazer login
              </button>
              <button
                type="button"
                onClick={() => setStep('email')}
                className="text-xs text-text-tertiary hover:text-text-primary"
              >
                ← Voltar
              </button>
            </div>
          </div>
        )}

        {/* Step: Verification Sent */}
        {step === 'verification-sent' && (
          <div className="text-center flex flex-col gap-4">
            <h2 className="font-sans text-lg font-semibold text-text-primary">Verifique seu e-mail</h2>
            <p className="font-sans text-xs text-text-secondary leading-relaxed">
              Enviamos um link de confirmação para <strong>{email}</strong>. Acesse sua caixa de entrada para ativar sua conta.
            </p>
            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full py-3 bg-text-primary text-bg font-sans text-sm font-medium rounded-card"
            >
              Ir para o Login
            </button>
          </div>
        )}

        <footer className="mt-8 pt-4 border-t border-border text-center font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
          Ambiente de avaliação técnica • Zenith Cert
        </footer>
      </div>
    </main>
  );
};
