import { Send, MessageCircle, Zap, Users, ShieldCheck, ImageOff, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const TELEGRAM_URL = "https://t.me/bdaifactcheck_bot";
const MESSENGER_URL = "https://www.facebook.com/share/1jUdfqw9Em/";

const channels = [
  {
    id: "telegram",
    icon: Send,
    name: "Telegram Bot",
    handle: "@bdaifactcheck_bot",
    desc: "Send a claim in chat or tag the bot in a group. Get an AI-researched, human-reviewed verdict with cited sources.",
    cta: "Open Telegram",
    url: TELEGRAM_URL,
  },
  {
    id: "messenger",
    icon: MessageCircle,
    name: "Facebook Messenger Bot",
    handle: "FactCheckBD Page",
    desc: "Use the same verification engine on Messenger. Submit a claim and receive an evidence-backed answer.",
    cta: "Open Messenger",
    url: MESSENGER_URL,
  },
];

const features = [
  { icon: Zap, title: "AI-assisted research", desc: "Instant evidence search across public sources" },
  { icon: ShieldCheck, title: "Human editorial review", desc: "Every published verdict is editor-checked" },
  { icon: Users, title: "Group chat ready", desc: "Mention the bot in any group or channel" },
];

const TelegramBot = () => (
  <section className="border-t border-border/60 bg-secondary/30">
    <div className="container py-16 md:py-20">
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-4 py-1.5 text-xs font-semibold text-accent-foreground border border-primary/10">
            <MessageCircle className="h-3.5 w-3.5" />
            OFFICIAL CHATBOTS · TELEGRAM & MESSENGER
          </div>
          <h2 className="mt-5 text-2xl md:text-3xl font-bold text-foreground">
            Fact-check where you chat
          </h2>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto text-sm md:text-base">
            Submit a claim on Telegram or Messenger. Our AI gathers publicly available evidence;
            a human editor reviews every published verdict before it is shared.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {channels.map((c) => (
            <div
              key={c.id}
              className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <c.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-foreground">{c.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{c.handle}</div>
                </div>
                <span className="ml-auto shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  LIVE
                </span>
              </div>

              <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">{c.desc}</p>

              <Button asChild size="lg" className="mt-5 w-full rounded-xl gap-2">
                <a href={c.url} target="_blank" rel="noopener noreferrer">
                  <c.icon className="h-4 w-4" />
                  {c.cta}
                </a>
              </Button>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-4">
              <f.icon className="h-5 w-5 text-primary" />
              <div className="mt-3 text-sm font-semibold text-foreground">{f.title}</div>
              <div className="mt-1 text-xs text-muted-foreground leading-relaxed">{f.desc}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center">
          <ImageOff className="h-5 w-5 shrink-0 text-muted-foreground" />
          <p className="flex-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            <span className="font-semibold text-foreground">Image and video forensics</span> are not
            available in chat. Use the website forensic tool for deepfake and edited-media checks.
          </p>
          <Button asChild variant="outline" size="sm" className="rounded-xl gap-2 sm:shrink-0">
            <Link to="/forensic">
              Check media <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  </section>
);

export default TelegramBot;