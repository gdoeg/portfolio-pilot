"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError, auth, clearToken, getToken, setToken, UserProfile } from "@/lib/apiClient";

function isInvalidLoginError(error: unknown): error is ApiError {
  if (!(error instanceof ApiError)) {
    return false;
  }

  return error.path === "/auth/login"
    && (error.status === 400 || error.status === 401)
    && /invalid credentials/i.test(error.detail);
}

interface AuthContextValue {
  token: string | null;
  user: UserProfile | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<UserProfile | null>;
  syncUser: (user: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(getToken()));

  const syncUser = useCallback((nextUser: UserProfile | null) => {
    setUser(nextUser);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await auth.me();
      setUser(profile);
      return profile;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearToken();
        setTokenState(null);
        setUser(null);
        return null;
      }
      throw error;
    }
  }, []);

  // Rehydrate from localStorage on mount
  useEffect(() => {
    if (!token) {
      return;
    }

    const currentToken = token;
    let isMounted = true;

    async function hydrateFromToken() {
      try {
        const parts = currentToken.split(".");
        if (parts.length !== 3) {
          clearToken();
          if (isMounted) {
            setTokenState(null);
          }
          return;
        }

        const payload = JSON.parse(atob(parts[1]));
        if (payload?.sub && isMounted) {
          setUser({
            id: "",
            email: payload.sub,
            first_name: null,
            last_name: null,
            username: null,
            cash_balance: 0,
            email_notifications_enabled: true,
            updated_at: new Date(0).toISOString(),
          });
        }

        await refreshUser();
      } catch {
        clearToken();
        if (isMounted) {
          setTokenState(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void hydrateFromToken();

    return () => {
      isMounted = false;
    };
  }, [refreshUser, token]);

  const login = useCallback(
    async (email: string, password: string) => {
      let response;

      try {
        response = await auth.login(email, password);
      } catch (error) {
        if (isInvalidLoginError(error)) {
          throw new Error("Wrong email/password.");
        }

        throw error;
      }

      setToken(response.access_token);
      setTokenState(response.access_token);
      try {
        await refreshUser();
      } catch {
        setUser({
          id: "",
          email,
          first_name: null,
          last_name: null,
          username: null,
          cash_balance: 0,
          email_notifications_enabled: true,
          updated_at: new Date(0).toISOString(),
        });
      }
      router.push("/dashboard");
    },
    [refreshUser, router]
  );

  const register = useCallback(
    async (email: string, password: string) => {
      await auth.register({ email, password });
      // After registration, automatically log in
      await login(email, password);
    },
    [login]
  );

  const logout = useCallback(() => {
    clearToken();
    setTokenState(null);
    setUser(null);
    router.push("/");
  }, [router]);

  return (
    <AuthContext.Provider value={{ token, user, isLoading, login, register, logout, refreshUser, syncUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
