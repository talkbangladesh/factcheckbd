import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Search, Microscope, Newspaper, Menu, Shield, Info, BookOpen, Eye, Wallet, X, Radar, Users } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import UserMenu from "./UserMenu";

const navItems = [
  { label: "Home", to: "/", icon: Home },
  { label: "Search", to: "/search", icon: Search },
  { label: "Forensic", to: "/forensic", icon: Microscope },
  { label: "All Facts", to: "/all-facts", icon: Newspaper },
];

const menuItems = [
  { label: "About", to: "/about", icon: Info, desc: "An initiative of Atlas AI Institute · Est. 2025" },
  { label: "Observatory", to: "/observatory", icon: Radar, desc: "Bangladesh misinformation intelligence" },
  { label: "Research", to: "/research", icon: BookOpen, desc: "Information integrity research areas" },
  { label: "Methodology", to: "/methodology", icon: BookOpen, desc: "How we verify, step by step" },
  { label: "Dataset", to: "/dataset", icon: BookOpen, desc: "Open verification data" },
  { label: "Impact", to: "/impact", icon: Eye, desc: "Coverage and growth indicators" },
  { label: "Governance & Transparency", to: "/transparency", icon: Eye, desc: "Editorial independence & disclosures" },
  { label: "Partnerships & Support", to: "/funding", icon: Wallet, desc: "Collaboration and sustainability" },
  { label: "Join With Us", to: "/join-with-us", icon: Users, desc: "Volunteer and community participation" },
];

const MobileBottomNav = () => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_12px_hsl(var(--foreground)/0.06)]"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-5 h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.label}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                active ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Open menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              Menu
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh]">
            <SheetHeader className="text-left">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <SheetTitle>FactCheckBD</SheetTitle>
                  <div className="text-xs text-muted-foreground">
                    An initiative of Atlas AI Institute
                  </div>
                </div>
              </div>
            </SheetHeader>

            <div className="mt-6 space-y-2">
              {menuItems.map((m) => {
                const Icon = m.icon;
                const active = pathname === m.to;
                return (
                  <Link
                    key={m.label}
                    to={m.to}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-4 rounded-xl border p-4 transition-colors ${
                      active
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/60 hover:bg-secondary/40"
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-lg ${
                        active ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-foreground">{m.label}</div>
                      <div className="text-xs text-muted-foreground">{m.desc}</div>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="mt-6 flex justify-center">
              <UserMenu />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
};

export default MobileBottomNav;