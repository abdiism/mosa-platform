import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ListingItem, PublicUser } from '@mosa/shared';
import { api, type LoginPayload, type RegisterPayload } from '@services/api-client.ts';
import { useI18n } from '@i18n/index.ts';
import { useToast } from '@ui/index.ts';

export type AuthModalMode = 'login' | 'register';

export interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  savedIds: string[];
  savedListings: ListingItem[];
  toggleSave: (listingId: string) => Promise<boolean>;
  isAuthModalOpen: boolean;
  authModalMode: AuthModalMode;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;
  login: (payload: LoginPayload) => Promise<PublicUser>;
  register: (payload: RegisterPayload) => Promise<PublicUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { dict } = useI18n();
  const { showToast } = useToast();

  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedListings, setSavedListings] = useState<ListingItem[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');

  const loadSaved = useCallback(async () => {
    try {
      const items = await api.saved.list();
      setSavedListings(items);
      setSavedIds(items.map((item) => item.id));
    } catch {
      setSavedListings([]);
      setSavedIds([]);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      const session = await api.auth.session();
      if (session.authenticated && session.user) {
        setUser(session.user);
        await loadSaved();
      } else {
        setUser(null);
        setSavedIds([]);
        setSavedListings([]);
      }
    } catch {
      setUser(null);
      setSavedIds([]);
      setSavedListings([]);
    } finally {
      setLoading(false);
    }
  }, [loadSaved]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const openAuthModal = useCallback((mode: AuthModalMode = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const login = useCallback(
    async (payload: LoginPayload): Promise<PublicUser> => {
      const session = await api.auth.login(payload);
      if (!session.user) {
        throw new Error(dict.common.errorGeneric);
      }
      setUser(session.user);
      setIsAuthModalOpen(false);
      await loadSaved();
      showToast({ title: dict.auth.welcomeBack, variant: 'success' });
      return session.user;
    },
    [dict.auth.welcomeBack, dict.common.errorGeneric, loadSaved, showToast],
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<PublicUser> => {
      const session = await api.auth.register(payload);
      if (!session.user) {
        throw new Error(dict.common.errorGeneric);
      }
      setUser(session.user);
      setIsAuthModalOpen(false);
      await loadSaved();
      showToast({ title: dict.auth.accountCreated, variant: 'success' });
      return session.user;
    },
    [dict.auth.accountCreated, dict.common.errorGeneric, loadSaved, showToast],
  );

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setUser(null);
      setSavedIds([]);
      setSavedListings([]);
      showToast({ title: dict.auth.loggedOut, variant: 'info' });
    }
  }, [dict.auth.loggedOut, showToast]);

  const toggleSave = useCallback(
    async (listingId: string): Promise<boolean> => {
      if (!user) {
        openAuthModal('login');
        return false;
      }

      const currentlySaved = savedIds.includes(listingId);
      setSavedIds((prev) =>
        currentlySaved ? prev.filter((id) => id !== listingId) : [...prev, listingId],
      );

      try {
        if (currentlySaved) {
          await api.saved.remove(listingId);
          setSavedListings((prev) => prev.filter((item) => item.id !== listingId));
          showToast({ title: dict.listing.savedRemoved, variant: 'info' });
          return false;
        } else {
          await api.saved.add(listingId);
          void loadSaved();
          showToast({ title: dict.listing.savedAdded, variant: 'success' });
          return true;
        }
      } catch (error) {
        setSavedIds((prev) =>
          currentlySaved ? [...prev, listingId] : prev.filter((id) => id !== listingId),
        );
        const message = error instanceof Error ? error.message : dict.common.errorGeneric;
        showToast({ title: message, variant: 'error' });
        return currentlySaved;
      }
    },
    [
      user,
      savedIds,
      openAuthModal,
      loadSaved,
      showToast,
      dict.listing.savedRemoved,
      dict.listing.savedAdded,
      dict.common.errorGeneric,
    ],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      savedIds,
      savedListings,
      toggleSave,
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      login,
      register,
      logout,
      refreshSession,
    }),
    [
      user,
      loading,
      savedIds,
      savedListings,
      toggleSave,
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      login,
      register,
      logout,
      refreshSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
