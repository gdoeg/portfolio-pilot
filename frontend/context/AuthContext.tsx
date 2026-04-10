"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { auth, clearToken, getToken, setToken } from "@/lib/apiClient";

interface AuthUser {
  email: string;
}

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Rehydrate from localStorage on mount
  useEffect(() => {
    const stored = getToken();
    if (stored) {
      setTokenState(stored);
      // Decode basic user info from JWT payload (no signature verification needed client-side)
      try {
        const parts = stored.split(".");
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          if (payload?.sub) setUser({ email: payload.sub });
        } else {
          clearToken();
        }
      } catch {
        // Invalid token format – clear it
        clearToken();
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await auth.login(email, password);
      setToken(response.access_token);
      setTokenState(response.access_token);
      setUser({ email });
      router.push("/dashboard");
    },
    [router]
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
    router.push("/login");
  }, [router]);

  return (
    <AuthContext.Provider value={{ token, user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
