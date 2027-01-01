import { useEffect, useState } from "react";
import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import { Card, CardContent } from "@/components/ui/card";
import { Database, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="border-t border-border/60 py-8">
    <h2 className="text-xl font-bold text-foreground mb-3">{title}</h2>
    <div className="text-sm text-muted-foreground leading-relaxed space-y-3">{children}</div>
  </section>
);

const schema = [
  ["claim", "string", "The verbatim text of the claim under review (Bangla or English)."],
  ["verdict", "enum", "One of: true, false, misleading, partially_true, unverified."],
  ["explanation", "text", "Editor-written reasoning summarising the evidence chain."],
  ["source", "array<url>", "Ordered list of source URLs and document references consulted."],
  ["date", "ISO 8601", "Date the claim was first observed and the date of verdict assignment."],
  ["category", "string", "Domain tag: politics, health, election, viral_media, science, religion, etc."],
  ["language", "enum", "bn or en."],
  ["origin", "string", "Where the claim was first observed (platform / outlet)."],
];

const Dataset = () => {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    supabase
      .from("fact_checks")
      .select("id", { count: "exact", head: true })
      .eq("published", true)
      .then(({ count: c }) => setCount(c ?? 0));
  }, []);

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main>
        <section className="relative overflow-hidden border-b border-border/50">
          <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-10" aria-hidden />
          <div className="container relative py-20 md:py-24 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-medium text-muted-foreground mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Open Verification Data
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              FactCheckBD <span className="text-primary">Open Verification Data</span>
            </h1>
            <p className="mt-5 text-base text-muted-foreground leading-relaxed">
              A structured, multilingual dataset of public claims and editor-verified
              assessments, maintained for fact-checking, research, and applied AI work on
              Bangladeshi misinformation.
            </p>
          </div>
        </section>

        <section className="container py-10 max-w-3xl">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="border-border/60">
              <CardContent className="p-5">
                <Database className="h-5 w-5 text-primary mb-2" />
                <div className="text-xs text-muted-foreground">Published verified records</div>
                <div className="text-2xl font-bold text-foreground">
                  {count === null ? "—" : count.toLocaleString("en-GB")}
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/60">
              <CardContent className="p-5">
                <div className="text-xs text-muted-foreground mt-7">Languages</div>
                <div className="text-2xl font-bold text-foreground">Bangla · English</div>
              </CardContent>
            </Card>
            <Card className="border-border/60">
              <CardContent className="p-5">
                <div className="text-xs text-muted-foreground mt-7">Update cadence</div>
                <div className="text-2xl font-bold text-foreground">Continuous</div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="container max-w-3xl">
          <Section title="Overview">
            <p>
              The dataset documents claims circulating in Bangladeshi public discourse —
              across news media, social platforms, archived sources, and public records —
              together with structured metadata and editor-assigned verdicts where
              available.
            </p>
            <p>
              The dataset supports three uses: (1) editorial fact-check production, (2)
              applied research on misinformation patterns, and (3) evaluation of AI
              systems for low-resource Bangla NLP tasks.
            </p>
          </Section>

          <Section title="Data structure">
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50 text-foreground">
                  <tr>
                    <th className="text-left p-3 font-semibold">Field</th>
                    <th className="text-left p-3 font-semibold">Type</th>
                    <th className="text-left p-3 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {schema.map((row) => (
                    <tr key={row[0]} className="border-t border-border">
                      <td className="p-3 font-mono text-xs text-foreground">{row[0]}</td>
                      <td className="p-3 font-mono text-xs text-muted-foreground">{row[1]}</td>
                      <td className="p-3 text-muted-foreground">{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="Sources">
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Bangladeshi news media (digital and broadcast transcripts)</li>
              <li>Public social media posts and forwarded messages flagged for review</li>
              <li>Government records, gazettes, and regulator publications</li>
              <li>Web archives and the Internet Archive for historical claims</li>
              <li>Reader-submitted tips via the public submission channel</li>
            </ul>
          </Section>

          <Section title="Labelling method">
            <p>
              Initial labelling is AI-assisted: candidate verdicts and source citations are
              proposed by language and retrieval models. All published labels are then
              reviewed and corrected by a human editor before they enter the verified
              partition of the dataset.
            </p>
            <p>
              The dataset distinguishes between <span className="font-mono text-xs">candidate</span>{" "}
              records (AI-assigned, unverified) and <span className="font-mono text-xs">verified</span>{" "}
              records (human-approved).
            </p>
          </Section>

          <Section title="Update frequency">
            <p>
              New candidate records are ingested continuously. The verified partition
              grows as editors complete reviews. A versioned snapshot is tagged at the end
              of each quarter.
            </p>
          </Section>

          <Section title="Ethical usage">
            <p>
              The dataset is intended for research, journalism, and public-interest
              applications. It must not be used to harass individuals, to train systems
              that generate misinformation, or to make automated content-moderation
              decisions without human oversight. Personally identifying information from
              non-public figures is excluded or redacted prior to release.
            </p>
          </Section>

          <Section title="Known limitations">
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Bangla-language coverage is broader than English; topical balance varies by period.</li>
              <li>Social-media samples are biased toward viral content and may not represent base rates.</li>
              <li>Candidate (unverified) labels may contain AI errors; only verified labels should be used as ground truth.</li>
              <li>Source URLs may decay; archived snapshots are recorded where possible but coverage is partial.</li>
            </ul>
          </Section>

          <Section title="Access policy">
            <ul className="list-disc pl-5 space-y-1.5">
              <li><span className="font-semibold text-foreground">Public:</span> all published fact-check articles are openly readable on factcheckbd.org.</li>
              <li><span className="font-semibold text-foreground">Research API (planned):</span> rate-limited API access to the verified partition for academic and non-commercial use.</li>
              <li><span className="font-semibold text-foreground">Restricted:</span> the full candidate partition and operational metadata are held internally and shared only under formal research agreements.</li>
            </ul>
          </Section>
        </section>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
};

export default Dataset;