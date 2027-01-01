import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, MessageSquareWarning } from "lucide-react";

const schema = z.object({
  user_reason: z
    .string()
    .trim()
    .min(10, { message: "অন্তত ১০ অক্ষরের কারণ লিখুন" })
    .max(2000, { message: "সর্বোচ্চ ২০০০ অক্ষর" }),
  proof_link: z
    .string()
    .trim()
    .max(500, { message: "লিংক খুব বড়" })
    .refine((v) => !v || /^https?:\/\/\S+$/i.test(v), { message: "সঠিক URL দিন (https://...)" }),
  user_email: z
    .string()
    .trim()
    .max(255)
    .refine((v) => !v || z.string().email().safeParse(v).success, {
      message: "সঠিক ইমেইল দিন",
    }),
});

interface Props {
  factCheckId: string;
  title: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm";
  className?: string;
}

const RequestRecheckDialog = ({ factCheckId, title, variant = "outline", size = "sm", className }: Props) => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [proof, setProof] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ user_reason: reason, proof_link: proof, user_email: email });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setSubmitting(true);
    const { data: auth } = await supabase.auth.getUser();
    const { error } = await supabase.from("review_requests").insert({
      fact_check_id: factCheckId,
      user_reason: parsed.data.user_reason,
      proof_links: parsed.data.proof_link ? [parsed.data.proof_link] : [],
      user_email: parsed.data.user_email || null,
      user_id: auth.user?.id ?? null,
    });
    setSubmitting(false);
    if (error) {
      toast.error("অনুরোধ পাঠানো যায়নি — আবার চেষ্টা করুন");
      return;
    }
    toast.success("ধন্যবাদ! আপনার যাচাইয়ের অনুরোধ জমা হয়েছে");
    setReason("");
    setProof("");
    setEmail("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} size={size} className={className}>
          <MessageSquareWarning className="h-4 w-4 mr-1.5" />
          যাচাইয়ের অনুরোধ জানান
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Request Re-check</DialogTitle>
          <DialogDescription>
            এই ফ্যাক্ট-চেকটি পুনরায় যাচাইয়ের অনুরোধ করুন। আমাদের সম্পাদকরা পর্যালোচনা করবেন।
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label>ফ্যাক্ট-চেক</Label>
            <Input value={title} readOnly disabled className="mt-1" />
          </div>
          <div>
            <Label htmlFor="rr-reason">কারণ *</Label>
            <Textarea
              id="rr-reason"
              rows={4}
              required
              maxLength={2000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="কেন এটি পুনরায় যাচাই করা দরকার তা বিস্তারিত লিখুন"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="rr-proof">প্রমাণ / লিংক (ঐচ্ছিক)</Label>
            <Input
              id="rr-proof"
              type="url"
              maxLength={500}
              value={proof}
              onChange={(e) => setProof(e.target.value)}
              placeholder="https://example.com/evidence"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="rr-email">ইমেইল (ঐচ্ছিক)</Label>
            <Input
              id="rr-email"
              type="email"
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1"
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Submit request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default RequestRecheckDialog;