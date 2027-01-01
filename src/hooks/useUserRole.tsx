import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { useAuth } from "./useAuth";

export type AppRole = "admin" | "editor" | "user";

export const useUserRole = () => {
  const { user } = useAuth();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminFlag, setAdminFlag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolvedUserId, setResolvedUserId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user) {
      setRoles([]);
      setAdminFlag(false);
      setLoading(false);
      setError(null);
      setResolvedUserId(null);
      return;
    }
    setLoading(true);
    setRoles([]);
    setAdminFlag(false);
    setError(null);
    let cancelled = false;
    (async () => {
      try {
        const [roleResult, adminResult] = await Promise.all([
          retryQuery(() => supabase.from("user_roles").select("role").eq("user_id", user.id)),
          retryQuery<boolean | null>(() => (supabase.rpc as any)("is_admin")),
        ]);
        if (cancelled) return;
        if (roleResult.error && adminResult.error) throw new Error("Could not verify admin access. Check your connection and retry.");
        setRoles((roleResult.data ?? []).map((r) => r.role as AppRole));
        setAdminFlag(adminResult.data === true);
      } catch (failure) {
        if (!cancelled) setError(failure instanceof Error ? failure.message : "Could not verify admin access. Please retry.");
      } finally {
        if (!cancelled) { setResolvedUserId(user.id); setLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id, attempt]);

  const identityMatches = Boolean(user && resolvedUserId === user.id);

  return {
    roles: identityMatches ? roles : [],
    loading: loading || Boolean(user && !identityMatches),
    error: identityMatches ? error : null,
    refetch: () => setAttempt((value) => value + 1),
    isAdmin: identityMatches && (roles.includes("admin") || adminFlag),
    isEditor: identityMatches && roles.includes("editor"),
  };
};