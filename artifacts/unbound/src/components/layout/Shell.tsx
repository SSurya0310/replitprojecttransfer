import { Link, useLocation } from "wouter";
import { Shield, Activity, GitCommitHorizontal, Grid2x2, Home, Search, List } from "lucide-react";
import { cn } from "@/lib/utils";

const LOGO = (
  <div className="flex items-center gap-2 px-2 py-4 mb-4">
    <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-background border border-border shadow-sm overflow-hidden">
      <div className="absolute inset-0 bg-primary/10" />
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" fill="currentColor" className="text-primary" />
        <path d="M12 22C12 22 4 18 4 12V5L12 2V22Z" fill="currentColor" className="text-primary/70" />
      </svg>
    </div>
    <span className="font-semibold text-lg tracking-tight">unbound</span>
  </div>
);

// Decorative, mostly-inert icon rail — an anchor evoking the host product's
// own chrome, sitting outside the labeled Unbound navigation below.
const RAIL_ICONS = [Shield, Grid2x2, Home, Search, List];

function IconRail() {
  return (
    <div className="w-12 border-r border-border bg-background/60 flex flex-col items-center py-4 gap-4">
      {RAIL_ICONS.map((Icon, i) => (
        <div
          key={i}
          className={cn(
            "w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground/50",
            i === 0 && "text-muted-foreground/80"
          )}
        >
          <Icon className="w-4 h-4" />
        </div>
      ))}
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { name: "Policies", href: "/", icon: Shield },
    { name: "Rollouts", href: "/rollouts", icon: GitCommitHorizontal },
    { name: "Activity", href: "/activity", icon: Activity },
  ];

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground selection:bg-primary/30">
      <IconRail />

      {/* Sidebar */}
      <div className="w-64 border-r border-border bg-background flex flex-col">
        <div className="px-4">
          {LOGO}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = location === item.href;
              return (
                <Link key={item.name} href={item.href} className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors hover-elevate",
                  active 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}>
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        <div className="flex-1 w-full max-w-6xl mx-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
