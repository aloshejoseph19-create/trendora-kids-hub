"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { loginAdminAction, logoutAdminAction, getAdminSessionAction } from "@/app/admin/actions";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: "owner" | "admin" | "editor";
  avatar?: string;
  lastLogin?: string;
}

interface AdminAuthContextType {
  user: AdminUser | null;
  role: "owner" | "admin" | "editor" | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isSupabaseAuth: boolean;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const isCloud = isSupabaseConfigured();

  // 1. Verify session on server mount via secure HTTP-only cookies
  useEffect(() => {
    let isMounted = true;

    async function checkSession() {
      try {
        const result = await getAdminSessionAction();
        if (isMounted) {
          if (result.success && result.user) {
            setUser(result.user);
          } else {
            setUser(null);
          }
        }
      } catch (err) {
        console.error("Failed to verify server session:", err);
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    checkSession();

    // 2. If Supabase is connected, listen to live auth state changes
    if (isCloud) {
      try {
        const supabase = createBrowserSupabaseClient();
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event) => {
          if (!isMounted) return;
          if (event === "SIGNED_OUT") {
            setUser(null);
          } else if (
            event === "SIGNED_IN" ||
            event === "TOKEN_REFRESHED" ||
            event === "USER_UPDATED"
          ) {
            const result = await getAdminSessionAction();
            if (!isMounted) return;
            if (result.success && result.user) {
              setUser(result.user);
            } else {
              setUser(null);
            }
          }
        });

        return () => {
          isMounted = false;
          subscription.unsubscribe();
        };
      } catch {
        // Fallback for offline mode
      }
    }

    return () => {
      isMounted = false;
    };
  }, [isCloud]);

  const login = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true);
      // Execute Server Action (sets HTTP-only cookies & verifies database role)
      const result = await loginAdminAction(email, pass);

      if (result.success && result.user) {
        if (isCloud) {
          try {
            const supabase = createBrowserSupabaseClient();
            await supabase.auth.getSession();
          } catch {
            // Non-fatal sync
          }
        }
        setUser(result.user);
        router.refresh();
        return { success: true };
      }

      setUser(null);
      return { success: false, error: result.error || "Authentication failed." };
    } catch (err: any) {
      return { success: false, error: err.message || "An unexpected error occurred during login." };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);
      await logoutAdminAction();
      if (isCloud) {
        try {
          const supabase = createBrowserSupabaseClient();
          await supabase.auth.signOut({ scope: "local" });
        } catch {
          // Cookies were already cleared by server action
        }
      }
      setUser(null);
      router.replace("/admin/login");
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
        isSupabaseAuth: isCloud,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return context;
};
