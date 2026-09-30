import { useState, useEffect } from 'react';
import type { User } from 'firebase/auth';
import { AuthService } from '../lib/auth';

/**
 * Validação segura de privilégios de administrador baseada em Custom Claims puras do Firebase Auth
 * e verificação de e-mail ativo.
 */
export function isUserAdmin(
  user: User | null,
  claims?: Record<string, any>
): boolean {
  if (!user) return false;
  const isEmailVerified = user.emailVerified === true;
  const hasAdminClaim = Boolean(claims?.admin === true || claims?.role === 'admin');
  return isEmailVerified && hasAdminClaim;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = AuthService.onAuthStateChange(async (currentUser) => {
      if (!isMounted) return;

      if (!currentUser) {
        setUser(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setUser(currentUser);

      try {
        const tokenResult = await currentUser.getIdTokenResult(true);
        if (isMounted) {
          setIsAdmin(isUserAdmin(currentUser, tokenResult.claims));
        }
      } catch {
        if (isMounted) {
          setIsAdmin(false);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  return {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin,
  };
}
