import { CheckCircle2, XCircle, AlertTriangle, HelpCircle, RefreshCw, LucideIcon } from "lucide-react";

export type VerdictKey = "true" | "false" | "misleading" | "unverified" | "partially_true";

export const verdictMeta: Record<VerdictKey, { label: string; chip: string; bg: string; icon: LucideIcon }> = {
  true: {
    label: "True",
    chip: "bg-emerald-600 text-white",
    bg: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800",
    icon: CheckCircle2,
  },
  false: {
    label: "False",
    chip: "bg-red-600 text-white",
    bg: "bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800",
    icon: XCircle,
  },
  misleading: {
    label: "Misleading",
    chip: "bg-orange-500 text-white",
    bg: "bg-orange-50 dark:bg-orange-950/40 border-orange-300 dark:border-orange-800",
    icon: AlertTriangle,
  },
  unverified: {
    label: "Unverified",
    chip: "bg-gray-500 text-white",
    bg: "bg-gray-100 dark:bg-gray-900/60 border-gray-300 dark:border-gray-700",
    icon: HelpCircle,
  },
  partially_true: {
    label: "Partially True",
    chip: "bg-blue-600 text-white",
    bg: "bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800",
    icon: RefreshCw,
  },
};
/**
 * AI-channel verdict presentation. Includes "not_a_claim", which the bots and the
 * AI search can return but which is never stored as a published fact-check.
 */
export const aiVerdictMeta: Record<string, { label: string; chip: string; bg: string; icon: LucideIcon }> = {
  ...verdictMeta,
  not_a_claim: {
    label: "Not a factual claim",
    chip: "bg-slate-600 text-white",
    bg: "bg-slate-100 dark:bg-slate-900/60 border-slate-300 dark:border-slate-700",
    icon: HelpCircle,
  },
};
