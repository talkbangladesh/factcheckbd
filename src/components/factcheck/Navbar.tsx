import { useEffect, useState } from "react";
import { ShieldCheck, Search, ArrowRight } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import UserMenu from "./UserMenu";
import ThemeToggle from "./ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

const navItems = [
  { label: "Fact-Checks", to: "/all-facts" },
  { label: "Observatory", to: "/observatory" },
  { label: "Research", to: "/research" },
  { label: "Dataset", to: "/dataset" },
  { label: "Methodology", to: "/methodology" },
  { label: "About", to: "/about" },
  { label: "Join With Us", to: "/join-with-us" },
];

const quickLinks = [
  { label: "All Fact-Checks", to: "/all-facts" },
  { label: "Bangladesh Misinformation Observatory", to: "/observatory" },
  { label: "Research & Publications", to: "/research" },
  { label: "Dataset", to: "/dataset" },
  { label: "Methodology", to: "/methodology" },
  { label: "Image Forensics", to: "/forensic" },
  { label: "Transparency & Governance", to: "/transparency" },
  { label: "Join With Us", to: "/join-with-us" },
];

const Navbar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="container flex h-16 items-center gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label="FactCheckBD home">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="leading-none">
            <div className="text-[15px] font-bold tracking-tight text-foreground">FactCheckBD</div>
            <div className="text-[10px] font-normal text-muted-foreground/80 whitespace-nowrap">
              An initiative of Atlas AI Institute
            </div>
          </div>
        </Link>

        <nav className="mx-auto hidden lg:flex items-center gap-0.5" aria-label="Primary">
          {navItems.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.label}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={`relative rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/70"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Search the platform"
            className="hidden md:inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:border-primary/40"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
            <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-medium">
              ⌘K
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Search"
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>
          <Button asChild size="sm" className="hidden sm:inline-flex rounded-lg font-semibold">
            <Link to="/search">Submit a Claim</Link>
          </Button>
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search claims, fact-checks and pages…"
          value={query}
          onValueChange={setQuery}
          onKeyDown={(e) => {
            if (e.key === "Enter" && query.trim()) {
              go(`/search?q=${encodeURIComponent(query.trim())}`);
            }
          }}
        />
        <CommandList>
          <CommandEmpty>Press Enter to verify this claim with AI-assisted search.</CommandEmpty>
          {query.trim() && (
            <CommandGroup heading="Verify">
              <CommandItem onSelect={() => go(`/search?q=${encodeURIComponent(query.trim())}`)}>
                <ArrowRight className="mr-2 h-4 w-4" />
                Fact-check “{query.trim()}”
              </CommandItem>
            </CommandGroup>
          )}
          <CommandGroup heading="Go to">
            {quickLinks.map((l) => (
              <CommandItem key={l.to} value={l.label} onSelect={() => go(l.to)}>
                {l.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </header>
  );
};

export default Navbar;
