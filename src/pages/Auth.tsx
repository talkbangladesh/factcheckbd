import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { safeAuthDestination, readAuthDestination, rememberAuthDestination, clearAuthDestination } from "@/lib/authRedirect";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Shield, Loader2 } from "lucide-react";
import { toast } from "sonner";

const emailSchema = z.string().trim().email().max(255);
const pwSchema = z.string().min(6).max(72);
const nameSchema = z.string().trim().min(1).max(100);

const Auth = () => {
  const nav = useNavigate();
  const location = useLocation();
  const next = new URLSearchParams(location.search).get("next");
  const destination = next === null ? readAuthDestination() : safeAuthDestination(next);
  const { user } = useAuth();
  const [tab, setTab] = useState("signin");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) { clearAuthDestination(); nav(destination, { replace: true }); }
  }, [user, nav, destination]);

  const handleEmail = async (mode: "signin" | "signup") => {
    try {
      emailSchema.parse(email);
      pwSchema.parse(pw);
      if (mode === "signup") nameSchema.parse(name);
    } catch (e: any) {
      toast.error(e.errors?.[0]?.message ?? "Invalid input");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: emailSchema.parse(email),
          password: pw,
          options: { emailRedirectTo: window.location.origin, data: { full_name: name } },
        });
        if (error) throw error;
        toast.success("Check your email to confirm your account before signing in.");
        setTab("signin");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: emailSchema.parse(email), password: pw });
        if (error) throw error;
        if (!data.session) throw new Error("Sign-in did not establish a session. Please try again.");
        toast.success("Welcome back!");
        clearAuthDestination();
        nav(destination, { replace: true });
      }
    } catch (e: any) {
      toast.error(e.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    rememberAuthDestination(destination);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) throw result.error;
      if (result.redirected) return;
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw error || new Error("Google sign-in did not establish a session. Please try again.");
      clearAuthDestination();
      nav(destination, { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Shield className="h-5 w-5" />
          </div>
          <span className="font-bold text-lg text-foreground">FactCheckBD</span>
        </Link>

        <Card className="border-border/60 shadow-[var(--shadow-elevated)]">
          <CardContent className="p-6 md:p-8">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>

              <Button variant="outline" className="w-full mt-6 gap-2" onClick={handleGoogle} disabled={busy}>
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
                </svg>
                Continue with Google
              </Button>

              <div className="relative my-5 text-center">
                <span className="bg-card px-2 text-xs text-muted-foreground relative z-10">OR</span>
                <div className="absolute inset-0 top-1/2 border-t border-border" />
              </div>

              <TabsContent value="signin" className="space-y-3 mt-0">
                <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input type="password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} />
                <Button className="w-full" onClick={() => handleEmail("signin")} disabled={busy}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign In
                </Button>
              </TabsContent>

              <TabsContent value="signup" className="space-y-3 mt-0">
                <Input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
                <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input type="password" placeholder="Password (min 6 chars)" value={pw} onChange={(e) => setPw(e.target.value)} />
                <Button className="w-full" onClick={() => handleEmail("signup")} disabled={busy}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} Create account
                </Button>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          By continuing you agree to FactCheckBD's terms of service.
        </p>
      </div>
    </div>
  );
};

export default Auth;