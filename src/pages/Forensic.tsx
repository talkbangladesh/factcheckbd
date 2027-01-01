import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ImageFactCheck from "@/components/factcheck/ImageFactCheck";
import { Microscope, Send, Loader2 } from "lucide-react";

const claimSchema = z.string().trim().min(5, "Add a few words of context").max(5000);
const urlSchema = z.string().trim().url().max(2000).optional().or(z.literal(""));

const Forensic = () => {
  const { user } = useAuth();
  const [link, setLink] = useState("");
  const [ctx, setCtx] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    try {
      claimSchema.parse(ctx);
      urlSchema.parse(link);
    } catch (e: any) {
      toast.error(e.errors?.[0]?.message ?? "Invalid input");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("claim_submissions").insert({
        claim: ctx,
        source_url: link || null,
        type: "forensic",
        user_id: user?.id ?? null,
      });
      if (error) throw error;
      toast.success("Submitted for forensic review!");
      setLink(""); setCtx("");
    } catch (e: any) {
      toast.error(e.message ?? "Submission failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main className="container py-10 md:py-16 max-w-4xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary mb-4">
            <Microscope className="h-3.5 w-3.5" /> FORENSIC ANALYSIS
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-foreground">
            Image & Video Forensics
          </h1>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            Detect AI-generated, manipulated, or out-of-context media. Upload a file or submit a claim for our forensic team.
          </p>
        </div>

        <div className="space-y-6">
          <ImageFactCheck />

          <Card className="border-border/60">
            <CardContent className="p-6 md:p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary mb-4">
                <Send className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Manual Submit</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Send a claim or media link to our forensic editors for review.
              </p>
              <div className="mt-5 space-y-4">
                <div>
                  <label className="text-sm font-semibold text-foreground">Media link</label>
                  <Input placeholder="https://..." value={link} onChange={(e) => setLink(e.target.value)} className="mt-2" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-foreground">Context</label>
                  <Textarea placeholder="Where did you see this? Why is it suspicious?" value={ctx} onChange={(e) => setCtx(e.target.value)} className="mt-2 min-h-[100px]" />
                </div>
                <Button size="lg" variant="outline" className="w-full gap-2" onClick={submit} disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Submit for forensic review
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <MobileBottomNav />
    </div>
  );
};

export default Forensic;