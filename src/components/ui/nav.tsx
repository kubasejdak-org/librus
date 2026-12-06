import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

// Big tappable tile with an icon and a label, for choosing where to go.
export function Tile({
  to,
  icon,
  children,
  emphasized = false,
  compact = false,
}: {
  to: string;
  icon: IconName;
  children: ReactNode;
  emphasized?: boolean;
  compact?: boolean;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-2 border border-theme-line/60 shadow-xs transition-colors hover:shadow-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black",
        compact
          ? "min-h-14 rounded-xl px-2 py-2 text-sm leading-tight font-semibold sm:px-3"
          : "min-h-32 flex-col justify-center rounded-2xl p-3 text-center text-xl font-bold",
        emphasized ? "bg-primary text-on-primary" : "bg-theme-soft text-on-theme-soft",
      )}
    >
      <Icon name={icon} className={compact ? "size-5 shrink-0" : "size-12"} />
      <span>{children}</span>
    </Link>
  );
}

export function TileGrid({ children, testId, compact }: { children: ReactNode; testId?: string; compact?: boolean }) {
  return (
    <div className={cn("grid grid-cols-2 gap-4 md:grid-cols-3", compact && "gap-2")} data-testid={testId}>
      {children}
    </div>
  );
}

// A prominent way back, instead of a text link.
export function BackLink({ to, children, compact }: { to: string; children: ReactNode; compact?: boolean }) {
  return (
    <Link
      to={to}
      className={cn(
        "inline-flex items-center gap-2 border border-theme-line/50 bg-theme-soft font-semibold text-on-theme-soft focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black",
        compact ? "min-h-12 rounded-lg px-2 text-sm" : "min-h-14 rounded-xl px-4 text-xl",
      )}
    >
      <Icon name="back" className={compact ? "size-5" : "size-7"} />
      {children}
    </Link>
  );
}

export function PageTitle({ icon, children }: { icon?: IconName; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-3xl font-bold">
      {icon && <Icon name={icon} className="size-10" />}
      {children}
    </h2>
  );
}

const TABS: { to: string; icon: IconName; label: string; end?: boolean; match: (path: string) => boolean }[] = [
  { to: "/", icon: "classes", label: "Klasy", end: true, match: (p) => p === "/" || p.startsWith("/klasy") },
  { to: "/przedmioty", icon: "subjects", label: "Przedmioty", match: (p) => p.startsWith("/przedmioty") },
  { to: "/kalendarz", icon: "calendar", label: "Kalendarz", match: (p) => p.startsWith("/kalendarz") },
  {
    to: "/ustawienia",
    icon: "settings",
    label: "Ustawienia",
    match: (p) => p.startsWith("/ustawienia") || p.startsWith("/nowy-rok"),
  },
];

export function BottomNav({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Menu główne"
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 gap-1 border-t border-theme-line/40 bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:gap-2"
    >
      {TABS.map((tab) => {
        const active = tab.match(pathname);
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border text-[12px] font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black min-[360px]:text-xs sm:text-sm",
              active
                ? "border-theme-line bg-primary text-on-primary"
                : "border-transparent bg-theme-soft text-on-theme-soft",
            )}
          >
            <Icon name={tab.icon} className="size-5" />
            {tab.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

// Hides a rarely used form behind a big button so screens stay simple.
export function AddToggle({
  label,
  open,
  onOpenChange,
  children,
}: {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  if (open) return <>{children}</>;
  return (
    <Button type="button" onClick={() => onOpenChange(true)} className="min-h-16 w-full sm:w-auto">
      <Icon name="plus" className="size-7" />
      {label}
    </Button>
  );
}
