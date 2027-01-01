import { Helmet } from "react-helmet-async";
import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import {
  Award,
  ArrowRight,
  BookOpen,
  Globe,
  MonitorPlay,
  Users,
  Search,
  ScanLine,
  BarChart3,
  ShieldCheck,
  Scale,
  Fingerprint,
  CheckCircle2,
  GraduationCap,
  Building2,
  Newspaper,
  MoveRight,
  ExternalLink,
  QrCode,
} from "lucide-react";

const highlights = [
  {
    icon: BookOpen,
    title: "64 Lessons",
    body: "A structured curriculum covering fact-checking, OSINT, media verification and investigative judgement.",
  },
  {
    icon: Globe,
    title: "6 Languages",
    body: "English, বাংলা, हिन्दी, اردو, العربية, Español — study in the language you work in.",
  },
  {
    icon: ArrowRight,
    title: "Sequential Learning",
    body: "Lessons unlock in order so every learner builds on a solid foundation before advancing.",
  },
  {
    icon: MonitorPlay,
    title: "Interactive Verification Workbenches",
    body: "Hands-on exercises that simulate real claim, image and source-verification tasks.",
  },
  {
    icon: Users,
    title: "Human/Practical Verification Skills",
    body: "Emphasis on practical judgement, source triangulation and ethical publication standards.",
  },
  {
    icon: Award,
    title: "Verifiable Certificate",
    body: "Earn a certificate with a unique ID and public QR verification upon successful completion.",
  },
];

const modules = [
  {
    icon: BookOpen,
    title: "Foundations of Fact-Checking & Information Literacy",
    body: "Core concepts: information disorder, verification ethics, claim assessment and source literacy.",
  },
  {
    icon: Search,
    title: "Sourcing, Evidence & Research Methods",
    body: "How to find, evaluate and weigh primary and secondary sources in fast-moving news cycles.",
  },
  {
    icon: Globe,
    title: "OSINT Fundamentals",
    body: "Open-source intelligence techniques for online investigation, footprinting and digital traces.",
  },
  {
    icon: ScanLine,
    title: "Digital Evidence, Media & Advanced Verification",
    body: "Image, video and audio verification basics plus metadata, reverse search and provenance checks.",
  },
  {
    icon: Users,
    title: "Social Media, Digital Traces & Online Verification",
    body: "Investigating profiles, viral content, platform behaviour and cross-platform verification.",
  },
  {
    icon: BarChart3,
    title: "Data, Statistics & Claim Analysis",
    body: "Reading data critically, spotting misleading framing and checking statistical claims.",
  },
  {
    icon: ShieldCheck,
    title: "Advanced Professional Verification & Investigative Practice",
    body: "Applying verification workflows under pressure, from breaking news to complex investigations.",
  },
  {
    icon: Scale,
    title: "Advanced Professional Investigation, Evidence Analysis & Publication Judgment",
    body: "Synthesising evidence, writing verdicts, managing corrections and publishing responsibly.",
  },
];

const audience = [
  { icon: Newspaper, title: "Journalists" },
  { icon: Search, title: "Researchers" },
  { icon: Building2, title: "Civil Society" },
  { icon: GraduationCap, title: "Students" },
  { icon: Users, title: "Educators" },
  { icon: Fingerprint, title: "Digital Investigators" },
  { icon: ShieldCheck, title: "Public-Interest Professionals" },
];

const glance = [
  { value: "8", label: "Modules", note: "Foundations to advanced" },
  { value: "64", label: "Lessons", note: "Sequential unlocking" },
  { value: "6", label: "Languages", note: "Incl. বাংলা & English" },
  { value: "70%", label: "Pass Mark", note: "Per graded evaluation" },
];

const enrolSteps = [
  {
    title: "Create your VERIFIED account",
    body: "Sign up free on the VERIFIED learning platform run by Atlas AI Institute.",
  },
  {
    title: "Choose your study language",
    body: "Progress is language-independent — switch anytime without losing your place.",
  },
  {
    title: "Complete the modules in order",
    body: "Study each lesson, practise in the verification workbenches and pass the evaluation.",
  },
  {
    title: "Claim your certificate",
    body: "Finish all modules to receive a certificate with a unique ID and public QR verification.",
  },
];

const faqs = [
  {
    q: "Who runs this course?",
    a: "VERIFIED is the education programme of Atlas AI Institute, the same institute behind FactCheckBD.",
  },
  {
    q: "Do I need prior experience in journalism?",
    a: "No. The programme starts with foundations of information literacy and builds progressively to advanced professional investigation.",
  },
  {
    q: "How long does it take to complete?",
    a: "It is self-paced. Most learners complete the 64 lessons over several weeks of part-time study.",
  },
  {
    q: "Is the certificate accredited?",
    a: "It is a professional training certificate issued by Atlas AI Institute. It does not represent university, government or external accreditation.",
  },
  {
    q: "Can I study in Bengali?",
    a: "Yes. The curriculum is available in English, বাংলা, हिन्दी, اردو, العربية and Español.",
  },
  {
    q: "What happens if I fail an evaluation?",
    a: "You can revisit the lesson material and retake the evaluation until you reach the 70% pass mark.",
  },
];

const Verified = () => {

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Helmet>
        <title>VERIFIED Course: Fact-Checking &amp; Digital Verification | FactCheckBD</title>
        <meta
          name="description"
          content="A professional certificate course in fact-checking, OSINT and digital verification — 8 modules, 64 lessons, 6 languages, from Atlas AI Institute."
        />
        <link rel="canonical" href="https://factcheckbd.org/verified" />
        <meta property="og:title" content="VERIFIED Professional Certificate in Fact-Checking & Digital Verification" />
        <meta
          property="og:description"
          content="8 modules, 64 lessons, 6 languages. Learn fact-checking, OSINT and media verification with a verifiable certificate."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://factcheckbd.org/verified" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Course",
            name: "VERIFIED — Professional Certificate in Fact-Checking & Digital Verification",
            description:
              "An 8-module, 64-lesson professional certificate programme in fact-checking, OSINT, media verification and investigative judgement.",
            provider: {
              "@type": "Organization",
              name: "Atlas AI Institute",
              sameAs: "https://verified.atlasai.institute/",
            },
            inLanguage: ["en", "bn", "hi", "ur", "ar", "es"],
            url: "https://factcheckbd.org/verified",
          })}
        </script>
      </Helmet>

      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/50">
          <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-10" aria-hidden />
          <div className="container relative py-20 md:py-24 text-center max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-medium text-muted-foreground mb-6">
              <Award className="h-3.5 w-3.5 text-primary" />
              VERIFIED
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              Professional Certificate in{" "}
              <span className="text-primary">Fact-Checking &amp; Digital Verification</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              “An educational initiative dedicated to building fact-checking, information literacy,
              verification, and digital investigation skills across global newsrooms and civil society.”
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button asChild size="lg" className="rounded-lg font-semibold gap-2">
                <a
                  href="https://verified.atlasai.institute/"
                  target="_blank"
                  rel="noreferrer"
                >
                  START LEARNING <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-lg font-semibold gap-2">
                <a
                  href="https://verified.atlasai.institute/"
                  target="_blank"
                  rel="noreferrer"
                >
                  EXPLORE COURSE <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </section>

        {/* Course Highlights */}
        <section className="container py-14 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Course Highlights</h2>
            <p className="mt-3 text-muted-foreground">
              A structured, practice-driven programme designed for real-world verification.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((h) => {
              const Icon = h.icon;
              return (
                <Card key={h.title} className="border-border/60 h-full">
                  <CardContent className="p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-foreground">{h.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{h.body}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Curriculum Preview */}
        <section className="container pb-14 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Curriculum Preview</h2>
            <p className="mt-3 text-muted-foreground">
              Eight modules that move from foundations to advanced professional practice.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {modules.map((m, i) => {
              const Icon = m.icon;
              return (
                <Card key={m.title} className="border-border/60 h-full">
                  <CardContent className="p-6 flex gap-4 items-start">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold tracking-widest text-primary mb-1">
                        MODULE {String(i + 1).padStart(2, "0")}
                      </div>
                      <h3 className="font-semibold text-foreground">{m.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{m.body}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Learning Experience */}
        <section className="border-t border-border/60 bg-secondary/30">
          <div className="container py-14 max-w-4xl">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">Learning Experience</h2>
              <p className="mt-3 text-muted-foreground">
                Progress through structured study, hands-on practice and assessment.
              </p>
            </div>
            <Card className="border-border/60">
              <CardContent className="p-6 md:p-8">
                <div className="grid gap-6 md:grid-cols-4">
                  {[
                    {
                      icon: BookOpen,
                      label: "Study",
                      desc: "Read, watch and explore each lesson.",
                    },
                    {
                      icon: MonitorPlay,
                      label: "Interactive Practice",
                      desc: "Use verification workbenches.",
                    },
                    {
                      icon: CheckCircle2,
                      label: "Graded Evaluation",
                      desc: "Score ≥70% to advance.",
                    },
                    {
                      icon: ArrowRight,
                      label: "Next Lesson",
                      desc: "Unlock the next module.",
                    },
                  ].map((step) => {
                    const Icon = step.icon;
                    return (
                      <div key={step.label} className="relative flex items-start gap-4 md:block md:text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground md:mx-auto">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <div className="font-semibold text-foreground">{step.label}</div>
                          <div className="text-xs text-muted-foreground">{step.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-8 border-t border-border/60 pt-5 text-sm text-muted-foreground leading-relaxed">
                  Progress is language-independent and lessons unlock sequentially, so learners can study
                  in any supported language without losing their place.
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Certificate */}
        <section className="container py-14 max-w-4xl">
          <Card className="border-border/60 bg-primary/5">
            <CardContent className="p-8 md:p-10 flex flex-col md:flex-row gap-6 items-start">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <Award className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground">Certificate of Completion</h2>
                <p className="mt-3 text-muted-foreground leading-relaxed">
                  Earn an official VERIFIED Certificate of Completion, issued with a unique certificate
                  ID and a public QR verification link. Certificates are awarded on successful completion
                  of the programme and can be shared on professional profiles.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium text-foreground">
                    <QrCode className="h-3.5 w-3.5 text-primary" /> QR Verification
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium text-foreground">
                    <Fingerprint className="h-3.5 w-3.5 text-primary" /> Unique Certificate ID
                  </span>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  This is a professional training certificate. It does not represent university,
                  government or external accreditation.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Who It's For */}
        <section className="container pb-14 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Who It's For</h2>
            <p className="mt-3 text-muted-foreground">
              Built for anyone who verifies information as part of their public-interest work.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {audience.map((a) => {
              const Icon = a.icon;
              return (
                <Card key={a.title} className="border-border/60">
                  <CardContent className="p-5 flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-medium text-foreground">{a.title}</span>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* FactCheckBD + VERIFIED */}
        <section className="border-t border-border/60 bg-secondary/30">
          <div className="container py-14 max-w-4xl">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">FactCheckBD + VERIFIED</h2>
              <p className="mt-3 text-muted-foreground">
                Two connected parts of one information-integrity ecosystem.
              </p>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <Card className="border-border/60 h-full">
                <CardContent className="p-6 md:p-8">
                  <div className="flex items-center gap-2 text-primary mb-3">
                    <GraduationCap className="h-5 w-5" />
                    <span className="text-xs font-bold tracking-wider">VERIFIED</span>
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-2">Learn &amp; Build Verification Skills</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    The training platform where professionals develop the methodological and practical
                    skills needed to investigate claims, verify media and publish responsibly.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-border/60 h-full">
                <CardContent className="p-6 md:p-8">
                  <div className="flex items-center gap-2 text-primary mb-3">
                    <ShieldCheck className="h-5 w-5" />
                    <span className="text-xs font-bold tracking-wider">FACTCHECKBD</span>
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-2">Verify &amp; Strengthen Information Integrity</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    The public-facing verification initiative that applies these standards to real
                    claims, publishes evidence-based fact-checks, and strengthens civic resilience.
                  </p>
                </CardContent>
              </Card>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
              {["LEARN", "PRACTICE", "VERIFY", "CONTRIBUTE"].map((word, i, arr) => (
                <div key={word} className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-sm font-semibold">
                    {word}
                  </span>
                  {i < arr.length - 1 && (
                    <MoveRight className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Course at a Glance */}
        <section className="container pb-14 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Course at a Glance</h2>
            <p className="mt-3 text-muted-foreground">
              Everything you need to know before you begin.
            </p>
          </div>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            {glance.map((g) => (
              <Card key={g.label} className="border-border/60">
                <CardContent className="p-5 text-center">
                  <div className="text-2xl font-bold text-primary">{g.value}</div>
                  <div className="mt-1 text-xs font-semibold tracking-wide text-foreground">{g.label}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{g.note}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* How to Enrol */}
        <section className="border-t border-border/60 bg-secondary/30">
          <div className="container py-14 max-w-4xl">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">How to Enrol</h2>
              <p className="mt-3 text-muted-foreground">
                Four simple steps from sign-up to certificate.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {enrolSteps.map((s, i) => (
                <Card key={s.title} className="border-border/60 h-full">
                  <CardContent className="p-6 flex gap-4 items-start">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
                      {i + 1}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{s.title}</h3>
                      <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{s.body}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="container py-14 max-w-3xl">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Frequently Asked Questions</h2>
          </div>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`item-${i}`}>
                <AccordionTrigger className="text-left font-semibold">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* Final CTA */}
        <section className="border-t border-border/60">
          <div className="container py-16 md:py-20 text-center max-w-3xl">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
              Build the Skills to Verify What Matters.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Join a growing community of professionals committed to evidence-based verification.
            </p>
            <Button asChild size="lg" className="mt-8 rounded-lg font-semibold gap-2">
              <a
                href="https://verified.atlasai.institute/"
                target="_blank"
                rel="noreferrer"
              >
                START LEARNING <ArrowRight className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </section>

      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
};

export default Verified;
