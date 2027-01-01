import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sparkles,
  Scale,
  Bot,
  PencilLine,
  Mail,
  MessageCircle,
  ShieldOff,
  Wallet,
  UserCheck,
  Handshake,
} from "lucide-react";

const sections = [
  {
    icon: Scale,
    title: "Editorial Independence",
    body:
      "FactCheckBD's editorial decisions are independent. No political party, government body, religious institution, or commercial sponsor has authority over the selection, investigation, or publication of fact-checks. Editorial leadership is structurally separated from any funding or operational entity.",
  },
  {
    icon: ShieldOff,
    title: "Non-Partisanship & Non-Government Influence",
    body:
      "We do not accept directives, pre-publication review, or content suggestions from political actors or government agencies. Topic selection is guided by public-interest criteria documented in our methodology.",
  },
  {
    icon: Wallet,
    title: "Funding Disclosure",
    body:
      "FactCheckBD is currently self-funded by its founder. We do not accept funding from political parties, government agencies, or entities with a direct interest in fact-check outcomes. Future grant and partnership funding will be disclosed publicly on the Funding & Roadmap page with named sources and amounts where permitted.",
  },
  {
    icon: Bot,
    title: "AI Usage Disclosure",
    body:
      "Artificial intelligence is used for claim detection, evidence retrieval, source aggregation, and language assistance. AI systems do not assign verdicts. No content is published solely on the basis of model output. Where AI summaries materially shape an article, this is disclosed in-line.",
  },
  {
    icon: UserCheck,
    title: "Human Final Authority",
    body:
      "Every published fact-check is reviewed and approved by a named human editor. The editor of record is responsible for accuracy, source verification, and adherence to the methodology.",
  },
  {
    icon: Handshake,
    title: "Conflict of Interest",
    body:
      "Staff and contributors disclose financial, political, and personal relationships that could affect their work. Anyone with a material conflict on a given topic is recused from that fact-check. Conflict disclosures are reviewed annually.",
  },
  {
    icon: PencilLine,
    title: "Correction Policy",
    body:
      "Errors are corrected openly. A dated correction notice is appended to the original article describing what changed and why. Articles are not silently edited or removed. A public correction log records all material corrections.",
  },
];

const Transparency = () => {
  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Navbar />
      <main>
        <section className="relative overflow-hidden border-b border-border/50">
          <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-10" aria-hidden />
          <div className="container relative py-20 md:py-24 text-center max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-medium text-muted-foreground mb-6">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Transparency & Governance
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              Transparency & <span className="text-primary">Governance</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              The principles, disclosures, and policies that govern how FactCheckBD
              operates.
            </p>
          </div>
        </section>

        <section className="container py-14 max-w-5xl">
          <div className="grid gap-5 md:grid-cols-2">
            {sections.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.title} className="border-border/60">
                  <CardContent className="p-7">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground mb-4">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="text-lg font-bold text-foreground">{s.title}</h2>
                    <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{s.body}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="container pb-20 max-w-5xl">
          <Card className="border-border/60 bg-secondary/40">
            <CardContent className="p-8 md:p-10">
              <span className="text-xs font-bold tracking-widest text-primary">CONTACT</span>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mt-2">
                Corrections, complaints, and tips
              </h2>
              <p className="mt-2 text-muted-foreground text-sm">
                We respond to substantive correction requests and complaints within 7
                working days.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <a
                  href="mailto:Contact@factcheckbd.org"
                  className="flex items-center gap-4 rounded-xl border border-border bg-background p-5 hover:border-primary transition-colors"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Email</div>
                    <div className="font-semibold text-foreground">Contact@factcheckbd.org</div>
                  </div>
                </a>
                <a
                  href="https://wa.me/8801989666676"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-4 rounded-xl border border-border bg-background p-5 hover:border-primary transition-colors"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">WhatsApp</div>
                    <div className="font-semibold text-foreground">+880 1989-666676</div>
                  </div>
                </a>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
};

export default Transparency;