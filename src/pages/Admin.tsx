import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { rememberAuthDestination } from "@/lib/authRedirect";
import { supabase } from "@/integrations/supabase/client";
import { retryQuery } from "@/lib/retryQuery";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Shield,
  Plus,
  Trash2,
  Upload,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  RefreshCw,
  LogOut,
  Loader2,
  FileUp,
  ImageIcon,
  MessageSquareWarning,
  MessageCircle,
  HelpCircle as HelpCircleIcon,
} from "lucide-react";

import { verdictMeta, VerdictKey } from "@/lib/verdict";
import Navbar from "@/components/factcheck/Navbar";
import ImageUploader from "@/components/admin/ImageUploader";
import BulkImport from "@/components/admin/BulkImport";
import SyncIndicator from "@/components/admin/SyncIndicator";
import ImageReviewQueue from "@/components/admin/ImageReviewQueue";
import UnverifiedQueue from "@/components/admin/UnverifiedQueue";
import ReviewRequests from "@/components/admin/ReviewRequests";
import WhatsAppRequests from "@/components/admin/WhatsAppRequests";
import { CATEGORIES as SITE_CATEGORIES } from "@/lib/categories";

import { useRealtimeSync } from "@/hooks/useRealtimeSync";

type Draft = {
  title: string;
  claim: string;
  verdict: VerdictKey;
  summary: string;
  category: string;
  language: "en" | "bn";
  image_url: string;
  image_path?: string;
  confidence: number;
  published: boolean;
};

const emptyDraft = (): Draft => ({
  title: "",
  claim: "",
  verdict: "unverified",
  summary: "",
  category: "",
  language: "en",
  image_url: "",
  image_path: undefined,
  confidence: 80,
  published: true,
});

const verdictKeys: VerdictKey[] = ["true", "false", "misleading", "partially_true", "unverified"];

export const CATEGORIES = SITE_CATEGORIES;

const Admin = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const { isAdmin, loading: roleLoading, error: roleError, refetch: refetchRole } = useUserRole();
  const navigate = useNavigate();
  const location = useLocation();

  const [drafts, setDrafts] = useState<Draft[]>([emptyDraft()]);
  const [submitting, setSubmitting] = useState(false);
  const [list, setList] = useState<any[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    if (authLoading || roleLoading) return;
    if (!user) {
      const returnTo = `${location.pathname}${location.search}${location.hash}`;
      rememberAuthDestination(returnTo);
      navigate(`/auth?next=${encodeURIComponent(returnTo)}`, { replace: true });
    }
  }, [user, authLoading, roleLoading, navigate, location.pathname, location.search, location.hash]);

  const loadList = useCallback(async () => {
    if (!isAdmin) return;
    const { data, error } = await retryQuery(() =>
      supabase
        .from("fact_checks")
        .select("id, title, verdict, category, language, published, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    );
    if (error) toast.error(error.message);
    else setList(data ?? []);
    setLoadingList(false);
  }, [isAdmin]);

  const { status, lastSync, retries, refresh } = useRealtimeSync({
    channel: "admin-fact-checks",
    tables: ["fact_checks", "media"],
    onChange: loadList,
  });

  const stats = useMemo(() => {
    const total = list.length;
    const counts: Record<string, number> = {};
    list.forEach((r) => {
      counts[r.verdict] = (counts[r.verdict] ?? 0) + 1;
    });
    const published = list.filter((r) => r.published).length;
    return { total, published, counts };
  }, [list]);

  const updateDraft = (i: number, patch: Partial<Draft>) =>
    setDrafts((d) => d.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const addDraft = () => setDrafts((d) => [...d, emptyDraft()]);
  const removeDraft = (i: number) =>
    setDrafts((d) => (d.length === 1 ? [emptyDraft()] : d.filter((_, idx) => idx !== i)));

  const submitAll = async () => {
    const valid = drafts.filter((d) => d.title.trim() && d.claim.trim());
    if (valid.length === 0) {
      toast.error("Add at least one post with title and claim");
      return;
    }
    setSubmitting(true);
    const payload = valid.map((d) => ({
      title: d.title.trim(),
      claim: d.claim.trim(),
      verdict: d.verdict,
      summary: d.summary.trim() || null,
      category: d.category.trim() || null,
      language: d.language,
      image_url: d.image_url.trim() || null,
      confidence: Math.max(0, Math.min(100, Number(d.confidence) || 0)),
      published: d.published,
      author_id: user?.id ?? null,
      sources: [],
      slug: "",
    }));
    const { error } = await retryQuery(() => supabase.from("fact_checks").insert(payload));
    setSubmitting(false);
    if (error) {
      toast.error(error.message || "Could not publish — connection issue. Try again.");
      return;
    }
    toast.success(`Published ${valid.length} fact-check${valid.length > 1 ? "s" : ""}`);
    setDrafts([emptyDraft()]);
    loadList();
  };

  const deleteOne = async (id: string) => {
    if (!confirm("Delete this fact-check?")) return;
    const { error } = await retryQuery(() => supabase.from("fact_checks").delete().eq("id", id));
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    loadList();
  };

  const togglePublish = async (id: string, published: boolean) => {
    const { error } = await retryQuery(() =>
      supabase.from("fact_checks").update({ published: !published }).eq("id", id)
    );
    if (error) return toast.error(error.message);
    loadList();
  };

  if (authLoading || roleLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container py-20 max-w-md">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{roleError ? "Admin access check unavailable" : "Admin access required"}</CardTitle>
              <CardDescription>
                {roleError || <>Signed in as <span className="font-mono">{user.email}</span>, but this account has no admin role.</>}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button onClick={refetchRole}>
                <RefreshCw className="h-4 w-4 mr-1.5" /> Retry
              </Button>
              <Button variant="outline" onClick={async () => { await signOut(); navigate("/auth?next=%2Fadmin"); }}>
                Switch account
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const verdictIcon: Record<VerdictKey, any> = {
    true: CheckCircle2,
    false: XCircle,
    misleading: AlertTriangle,
    unverified: HelpCircle,
    partially_true: RefreshCw,
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-primary-soft p-2">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                Admin Dashboard
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-1 ml-1">
              Manage fact-checks, publish in bulk, monitor activity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SyncIndicator status={status} lastSync={lastSync} retries={retries} onRefresh={refresh} />
            <Badge variant="secondary" className="font-mono text-xs">
              {user?.email}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await signOut();
                navigate("/");
              }}
            >
              <LogOut className="h-4 w-4 mr-1.5" /> Sign out
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Fact-Checks" value={stats.total} icon={FileText} />
          <StatCard label="Published" value={stats.published} icon={CheckCircle2} />
          <StatCard label="True" value={stats.counts.true ?? 0} icon={CheckCircle2} tone="success" />
          <StatCard label="False" value={stats.counts.false ?? 0} icon={XCircle} tone="destructive" />
        </div>

        <Tabs defaultValue="bulk" className="w-full">
          <TabsList>
            <TabsTrigger value="bulk">
              <Upload className="h-4 w-4 mr-1.5" /> Bulk Post
            </TabsTrigger>
            <TabsTrigger value="import">
              <FileUp className="h-4 w-4 mr-1.5" /> Bulk Import
            </TabsTrigger>
            <TabsTrigger value="image-review">
              <ImageIcon className="h-4 w-4 mr-1.5" /> Image Review
            </TabsTrigger>
            <TabsTrigger value="unverified">
              <HelpCircleIcon className="h-4 w-4 mr-1.5" /> Unverified Queue
            </TabsTrigger>
            <TabsTrigger value="requests">
              <MessageSquareWarning className="h-4 w-4 mr-1.5" /> Review Requests
            </TabsTrigger>
            <TabsTrigger value="whatsapp">
              <MessageCircle className="h-4 w-4 mr-1.5" /> WhatsApp
            </TabsTrigger>

            <TabsTrigger value="manage">
              <FileText className="h-4 w-4 mr-1.5" /> Manage
            </TabsTrigger>
          </TabsList>

          {/* Bulk poster */}
          <TabsContent value="bulk" className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Create multiple fact-checks</h2>
                <p className="text-sm text-muted-foreground">
                  Add as many posts as you need, set verdicts, and publish all at once.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={addDraft}>
                  <Plus className="h-4 w-4 mr-1.5" /> Add post
                </Button>
                <Button onClick={submitAll} disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-1.5" />
                  )}
                  Publish all ({drafts.filter((d) => d.title.trim() && d.claim.trim()).length})
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              {drafts.map((draft, i) => {
                const meta = verdictMeta[draft.verdict];
                const Icon = verdictIcon[draft.verdict];
                return (
                  <Card key={i} className="border-border/60">
                    <CardHeader className="flex flex-row items-center justify-between pb-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          Post #{i + 1}
                        </Badge>
                        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${meta.chip}`}>
                          <Icon className="h-3 w-3" />
                          {meta.label}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeDraft(i)}
                        aria-label="Remove post"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </CardHeader>
                    <CardContent className="grid gap-3 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <Label>Title *</Label>
                        <Input
                          value={draft.title}
                          onChange={(e) => updateDraft(i, { title: e.target.value })}
                          placeholder="Short headline of the fact-check"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label>Claim *</Label>
                        <Textarea
                          rows={2}
                          value={draft.claim}
                          onChange={(e) => updateDraft(i, { claim: e.target.value })}
                          placeholder="The exact claim being checked"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label>Summary</Label>
                        <Textarea
                          rows={3}
                          value={draft.summary}
                          onChange={(e) => updateDraft(i, { summary: e.target.value })}
                          placeholder="Explanation of the verdict"
                        />
                      </div>
                      <div>
                        <Label>Verdict</Label>
                        <Select
                          value={draft.verdict}
                          onValueChange={(v) => updateDraft(i, { verdict: v as VerdictKey })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {verdictKeys.map((k) => (
                              <SelectItem key={k} value={k}>
                                {verdictMeta[k].label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Language</Label>
                        <Select
                          value={draft.language}
                          onValueChange={(v) => updateDraft(i, { language: v as "en" | "bn" })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="en">English</SelectItem>
                            <SelectItem value="bn">Bangla</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Category</Label>
                        <Select
                          value={draft.category || undefined}
                          onValueChange={(v) => updateDraft(i, { category: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {CATEGORIES.map((c) => (
                              <SelectItem key={c} value={c}>
                                {c}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Confidence (%)</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={draft.confidence}
                          onChange={(e) =>
                            updateDraft(i, { confidence: Number(e.target.value) })
                          }
                        />
                      </div>
                      <div className="md:col-span-2">
                        <ImageUploader
                          value={draft.image_url}
                          path={draft.image_path}
                          onChange={(url, path) => updateDraft(i, { image_url: url, image_path: path })}
                        />
                      </div>
                      <div className="md:col-span-2 flex items-center justify-between rounded-md border border-border p-3">
                        <div>
                          <p className="text-sm font-medium">Publish immediately</p>
                          <p className="text-xs text-muted-foreground">
                            Off = save as draft (admins/editors only)
                          </p>
                        </div>
                        <Switch
                          checked={draft.published}
                          onCheckedChange={(v) => updateDraft(i, { published: v })}
                        />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Bulk import */}
          <TabsContent value="import" className="mt-4">
            <BulkImport userId={user?.id} userEmail={user?.email ?? null} onDone={loadList} />
          </TabsContent>

          {/* Image fact-check review */}
          <TabsContent value="image-review" className="mt-4">
            <ImageReviewQueue onPublished={loadList} />
          </TabsContent>

          {/* Unverified claims */}
          <TabsContent value="unverified" className="mt-4">
            <UnverifiedQueue onUpdated={loadList} />
          </TabsContent>

          {/* User review requests */}
          <TabsContent value="requests" className="mt-4">
            <ReviewRequests onUpdated={loadList} />
          </TabsContent>

          {/* WhatsApp bot requests */}
          <TabsContent value="whatsapp" className="mt-4">
            <WhatsAppRequests />
          </TabsContent>


          {/* Manage */}
          <TabsContent value="manage" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent fact-checks</CardTitle>
                <CardDescription>Last 100 entries — toggle publish or delete.</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingList ? (
                  <div className="flex justify-center py-10">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  </div>
                ) : list.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    No fact-checks yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Title</TableHead>
                          <TableHead>Verdict</TableHead>
                          <TableHead>Lang</TableHead>
                          <TableHead>Published</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {list.map((row) => {
                          const meta = verdictMeta[row.verdict as VerdictKey];
                          return (
                            <TableRow key={row.id}>
                              <TableCell className="max-w-[320px] truncate font-medium">
                                {row.title}
                              </TableCell>
                              <TableCell>
                                <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${meta?.chip ?? ""}`}>
                                  {meta?.label ?? row.verdict}
                                </span>
                              </TableCell>
                              <TableCell className="uppercase text-xs">{row.language}</TableCell>
                              <TableCell>
                                <Switch
                                  checked={row.published}
                                  onCheckedChange={() => togglePublish(row.id, row.published)}
                                />
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => deleteOne(row.id)}
                                  aria-label="Delete"
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

const StatCard = ({
  label,
  value,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number;
  icon: any;
  tone?: "default" | "success" | "destructive";
}) => {
  const toneClass =
    tone === "success"
      ? "text-emerald-600 bg-emerald-500/10"
      : tone === "destructive"
      ? "text-destructive bg-destructive/10"
      : "text-primary bg-primary-soft";
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`rounded-lg p-2 ${toneClass}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold leading-tight">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default Admin;