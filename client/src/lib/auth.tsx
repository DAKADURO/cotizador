import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { Distributor } from "@shared/schema";

let csrfToken: string | null = null;

async function getCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  const res = await fetch("/api/csrf-token", { credentials: "include" });
  if (res.ok) {
    const data = await res.json();
    csrfToken = data.token;
    return csrfToken!;
  }
  throw new Error("Failed to fetch CSRF token");
}

function invalidateCsrf() { csrfToken = null; }

async function postWithCsrf(url: string, body: unknown): Promise<Response> {
  const token = await getCsrfToken();
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
    body: JSON.stringify(body),
    credentials: "include",
  });
  if (res.status === 403) {
    const cloned = res.clone();
    const text = await cloned.text();
    if (text.includes("CSRF")) {
      invalidateCsrf();
      const newToken = await getCsrfToken();
      return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": newToken },
        body: JSON.stringify(body),
        credentials: "include",
      });
    }
  }
  return res;
}

interface LoginResult {
  success: boolean;
  error?: string;
  requiresTwoFactor?: boolean;
  userId?: string;
}

interface AuthContextType {
  distributor: Distributor | null;
  isLoading: boolean;
  loginWithPassword: (email: string, password: string, rememberMe: boolean) => Promise<LoginResult>;
  verifyTwoFactor: (userId: string, code: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [distributor, setDistributor] = useState<Distributor | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setDistributor(data.distributor);
      }
    } catch (error) {
      console.error("Auth check failed:", error);
    } finally {
      setIsLoading(false);
    }
  }

  async function loginWithPassword(
    email: string, 
    password: string, 
    rememberMe: boolean
  ): Promise<LoginResult> {
    try {
      const res = await postWithCsrf("/api/auth/login", { email, password, rememberMe });
      const data = await res.json();
      
      if (!res.ok) {
        return { success: false, error: data.error || "Error de autenticación" };
      }
      
      if (data.requiresTwoFactor) {
        return { 
          success: true, 
          requiresTwoFactor: true, 
          userId: data.userId 
        };
      }
      
      setDistributor(data.distributor);
      return { success: true };
    } catch (error) {
      console.error("Login failed:", error);
      return { success: false, error: "Error de conexión" };
    }
  }

  async function verifyTwoFactor(
    userId: string, 
    code: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await postWithCsrf("/api/auth/verify-2fa", { userId, code });
      const data = await res.json();
      
      if (!res.ok) {
        return { success: false, error: data.error || "Código inválido" };
      }
      
      setDistributor(data.distributor);
      return { success: true };
    } catch (error) {
      console.error("2FA verification failed:", error);
      return { success: false, error: "Error de conexión" };
    }
  }

  function logout() {
    getCsrfToken().then(token => {
      fetch("/api/auth/logout", {
        method: "POST",
        headers: { "X-CSRF-Token": token },
        credentials: "include",
      });
    }).catch(() => {
      fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    });
    setDistributor(null);
    invalidateCsrf();
  }

  return (
    <AuthContext.Provider value={{ 
      distributor, 
      isLoading, 
      loginWithPassword, 
      verifyTwoFactor, 
      logout, 
      checkAuth 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
