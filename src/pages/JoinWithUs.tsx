import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/factcheck/Navbar";
import MobileBottomNav from "@/components/factcheck/MobileBottomNav";
import SiteFooter from "@/components/factcheck/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import {
  Users,
  ArrowRight,
  CheckCircle2,
  Heart,
  Globe,
  ShieldCheck,
  Megaphone,
  PenTool,
  Code,
  Camera,
  Loader2,
} from "lucide-react";

const expertiseOptions = [
  { id: "research", label: "Research & Fact-Checking", icon: ShieldCheck },
  { id: "writing", label: "Writing / Editing", icon: PenTool },
  { id: "translation", label: "Translation / Localization", icon: Globe },
  { id: "social", label: "Social Media / Outreach", icon: Megaphone },
  { id: "design", label: "Design / Photography", icon: Camera },
  { id: "tech", label: "Tech / Development", icon: Code },
  { id: "community", label: "Community Organizing", icon: Users },
];

const volunteerSchema = z.object({
  full_name: z.string().trim().min(2, { message: "Full name is required" }).max(100),
  email: z.string().trim().email({ message: "Valid email is required" }).max(255),
  phone: z.string().trim().max(50).optional(),
  location: z.string().trim().max(100).optional(),
  expertise: z.array(z.string()).min(1, { message: "Select at least one area of expertise" }),
  other_expertise: z.string().trim().max(200).optional(),
  motivation: z.string().trim().min(20, { message: "Please share a brief motivation (20+ characters)" }).max(1500),
  portfolio_url: z.string().trim().url({ message: "Must be a valid URL" }).max(500).optional().or(z.literal("")),
});

type VolunteerForm = z.infer<typeof volunteerSchema>;

const JoinWithUs = () => {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VolunteerForm>({
    resolver: zodResolver(volunteerSchema),
    defaultValues: {
      expertise: [],
    },
  });

  const selectedExpertise = watch("expertise") ?? [];

  const toggleExpertise = (id: string) => {
    const next = selectedExpertise.includes(id)
      ? selectedExpertise.filter((x) => x !== id)
      : [...selectedExpertise, id];
    setValue("expertise", next, { shouldValidate: true });
  };

  const onSubmit = async (data: VolunteerForm) => {
    try {
      const { error } = await supabase.from("volunteer_applications").insert({
        full_name: data.full_name,
        email: data.email,
        phone: data.phone || null,
        location: data.location || null,
        expertise: data.expertise,
        other_expertise: data.other_expertise || null,
        motivation: data.motivation,
        portfolio_url: data.portfolio_url || null,
      });

      if (error) throw error;

      setSubmitted(true);
      toast.success("Application submitted! We'll review your request and contact you soon.");
      reset();
    } catch (err: any) {
      toast.error(err?.message || "Could not submit application. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Helmet>
        <title>Join With Us — FactCheckBD Volunteers</title>
        <meta
          name="description"
          content="Become a volunteer with FactCheckBD. Help fight misinformation, build media literacy, and strengthen information integrity in Bangladesh."
        />
        <link rel="canonical" href="https://factcheckbd.org/join-with-us" />
        <meta property="og:title" content="Join With Us — FactCheckBD Volunteers" />
        <meta
          property="og:description"
          content="Become a volunteer with FactCheckBD. Help fight misinformation, build media literacy, and strengthen information integrity in Bangladesh."
        />
        <meta property="og:url" content="https://factcheckbd.org/join-with-us" />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Join With Us — FactCheckBD Volunteers",
            description:
              "Become a volunteer with FactCheckBD. Help fight misinformation, build media literacy, and strengthen information integrity in Bangladesh.",
            url: "https://factcheckbd.org/join-with-us",
          })}
        </script>
      </Helmet>

      <Navbar />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/50">
          <div className="absolute inset-0 bg-[var(--gradient-hero)] opacity-10" aria-hidden />
          <div className="container relative py-16 md:py-22 text-center max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-4 py-1.5 text-xs font-medium text-muted-foreground mb-5">
              <Users className="h-3.5 w-3.5 text-primary" />
              Community & Volunteers
            </div>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-foreground">
              Join the Fight Against <span className="text-primary">Misinformation</span>
            </h1>
            <p className="mt-4 text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              FactCheckBD is building a community of researchers, writers, translators, designers,
              developers, and civic volunteers committed to information integrity in Bangladesh.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button asChild size="lg" className="rounded-lg font-semibold gap-2">
                <a href="#volunteer-form">
                  Become a Volunteer <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-lg font-semibold">
                <a href="mailto:Contact@factcheckbd.org">Contact Us</a>
              </Button>
            </div>
          </div>
        </section>

        {/* Why join */}
        <section className="container py-14 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Why Volunteer With Us?</h2>
            <p className="mt-3 text-muted-foreground">
              Contribute your skills to a public-interest information integrity initiative.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "Verify Claims",
                body: "Research and fact-check viral claims, images, and videos affecting Bangladesh.",
              },
              {
                icon: Globe,
                title: "Build Literacy",
                body: "Help produce accessible media-literacy content in Bangla and English.",
              },
              {
                icon: Heart,
                title: "Civic Impact",
                body: "Strengthen public resilience against disinformation and online manipulation.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="border-border/60 h-full">
                  <CardContent className="p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-foreground">{item.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{item.body}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Volunteer form */}
        <section id="volunteer-form" className="border-t border-border/60 bg-secondary/30">
          <div className="container py-14 max-w-3xl">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">Volunteer Application</h2>
              <p className="mt-3 text-muted-foreground">
                Tell us about yourself and how you'd like to contribute.
              </p>
            </div>

            <Card className="border-border/60">
              <CardContent className="p-6 md:p-8">
                {submitted ? (
                  <div className="text-center py-8">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
                      <CheckCircle2 className="h-7 w-7" />
                    </div>
                    <h3 className="mt-5 text-xl font-bold text-foreground">Application Received</h3>
                    <p className="mt-2 text-muted-foreground max-w-md mx-auto">
                      Thank you for your interest. Our team will review your application and reach out via email.
                    </p>
                    <Button
                      variant="outline"
                      className="mt-6 rounded-lg"
                      onClick={() => setSubmitted(false)}
                    >
                      Submit another application
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="full_name">Full Name *</Label>
                        <Input
                          id="full_name"
                          placeholder="Your full name"
                          {...register("full_name")}
                        />
                        {errors.full_name && (
                          <p className="text-xs text-destructive">{errors.full_name.message}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email *</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="you@example.com"
                          {...register("email")}
                        />
                        {errors.email && (
                          <p className="text-xs text-destructive">{errors.email.message}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone / WhatsApp</Label>
                        <Input id="phone" placeholder="+880 1XXX-XXXXXX" {...register("phone")} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="location">Location</Label>
                        <Input id="location" placeholder="City / District" {...register("location")} />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label>Areas of Expertise *</Label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {expertiseOptions.map((opt) => {
                          const Icon = opt.icon;
                          const checked = selectedExpertise.includes(opt.id);
                          return (
                            <label
                              key={opt.id}
                              className={`flex items-center gap-3 rounded-xl border p-4 cursor-pointer transition-colors ${
                                checked
                                  ? "border-primary bg-primary/5"
                                  : "border-border hover:bg-secondary/40"
                              }`}
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggleExpertise(opt.id)}
                              />
                              <Icon className="h-4 w-4 text-primary" />
                              <span className="text-sm font-medium text-foreground">{opt.label}</span>
                            </label>
                          );
                        })}
                      </div>
                      {errors.expertise && (
                        <p className="text-xs text-destructive">{errors.expertise.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="other_expertise">Other Expertise</Label>
                      <Input
                        id="other_expertise"
                        placeholder="Any other skill or experience you'd like to share"
                        {...register("other_expertise")}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="motivation">Why do you want to join? *</Label>
                      <Textarea
                        id="motivation"
                        rows={5}
                        placeholder="Share a brief motivation, relevant experience, and how you plan to contribute..."
                        {...register("motivation")}
                      />
                      {errors.motivation && (
                        <p className="text-xs text-destructive">{errors.motivation.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="portfolio_url">Portfolio / Profile URL</Label>
                      <Input
                        id="portfolio_url"
                        type="url"
                        placeholder="https://..."
                        {...register("portfolio_url")}
                      />
                      {errors.portfolio_url && (
                        <p className="text-xs text-destructive">{errors.portfolio_url.message}</p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      size="lg"
                      className="w-full rounded-lg font-semibold gap-2"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
                        </>
                      ) : (
                        <>
                          Become a Volunteer <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center">
                      By submitting, you agree to be contacted by FactCheckBD about volunteer opportunities.
                    </p>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
};

export default JoinWithUs;
