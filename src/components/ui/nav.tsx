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
  tone = "green",
}: {
  to: string;
  icon: IconName;
  children: ReactNode;
  tone?: "green" | "white";
}) {
  return (
    <Link
      to={to}
      className={cn(
        "flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-black p-3 text-center text-xl font-bold text-black focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black",
        tone === "green" ? "bg-primary" : "bg-white",
      )}
    >
      <Icon name={icon} className="size-12" />
      <span>{children}</span>
    </Link>
  );
}

export function TileGrid({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3" data-testid={testId}>
      {children}
    </div>
  );
}

// A prominent way back, instead of a text link.
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-14 items-center gap-2 rounded-xl border-2 border-black bg-white px-4 text-xl font-semibold text-black focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black"
    >
      <Icon name="back" className="size-7" />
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
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 gap-2 border-t-2 border-black bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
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
              "flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl text-lg font-bold text-black focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black",
              active ? "bg-primary" : "bg-white",
            )}
          >
            <Icon name={tab.icon} className="size-7" />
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
