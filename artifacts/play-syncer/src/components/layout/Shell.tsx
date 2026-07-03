import { useState, useCallback } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Gamepad2,
  AlertTriangle,
  User,
  LogOut,
  Menu,
  Moon,
  Sun,
  Bell,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { useGetAdminMe, getGetAdminMeQueryKey } from "@workspace/api-client-react";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "داشبورد", icon: LayoutDashboard },
  { href: "/games", label: "بازی‌ها", icon: Gamepad2 },
  { href: "/report", label: "گزارش مشکل", icon: AlertTriangle },
  { href: "/profile", label: "پروفایل", icon: User },
];

function isActive(location: string, href: string) {
  if (href === "/") return location === "/";
  return location === href || location.startsWith(href + "/");
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: admin, isLoading } = useGetAdminMe({
    query: { queryKey: getGetAdminMeQueryKey() },
  });
  const { theme, setTheme } = useTheme();

  // Sidebar collapse state — persisted to localStorage
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });

  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("sidebar-collapsed", String(next));
      } catch {}
      return next;
    });
  }, []);

  const initials = admin
    ? `${admin.firstName[0]}${admin.lastName[0]}`
    : "PS";

  // ─────────────────────────────────────────────────────────────
  // Sidebar inner content (reused for desktop + mobile sheet)
  // ─────────────────────────────────────────────────────────────
  const SidebarContent = ({ forceExpanded = false }: { forceExpanded?: boolean }) => {
    const show = forceExpanded || !collapsed;
    return (
      <div
        className={cn(
          "flex flex-col h-full border-l border-border/60 transition-all duration-300 relative",
          "bg-sidebar",
        )}
      >
        {/* ── Brand / Logo ── */}
        <div
          className={cn(
            "flex items-center gap-3 border-b border-border/40 shrink-0",
            show ? "px-5 py-5" : "px-0 py-5 justify-center",
          )}
        >
          {/* PlayStation-style controller icon as brand mark */}
          <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0 glow-primary">
            <Gamepad2 className="w-5 h-5 text-primary" />
          </div>
          {show && (
            <div className="overflow-hidden">
              <h2 className="text-xl font-black text-primary tracking-tight leading-none">
                PlaySyncer
              </h2>
              <p className="text-[11px] text-muted-foreground mt-0.5 font-mono tracking-widest uppercase">
                Inventory OS
              </p>
            </div>
          )}
        </div>

        {/* ── Navigation ── */}
        <nav className={cn("flex-1 py-4 space-y-0.5", show ? "px-3" : "px-2")}>
          {navItems.map((item) => {
            const active = isActive(location, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md transition-all duration-150 group relative",
                  show ? "px-3 py-2.5" : "px-0 py-2.5 justify-center",
                  active
                    ? "nav-active-gaming text-primary font-semibold"
                    : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
                )}
                title={!show ? item.label : undefined}
              >
                <Icon
                  size={19}
                  className={cn(
                    "shrink-0 transition-transform duration-150",
                    active ? "text-primary" : "group-hover:scale-110",
                  )}
                />
                {show && <span className="text-sm">{item.label}</span>}
                {/* Active dot for collapsed mode */}
                {!show && active && (
                  <span className="absolute -left-0.5 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* ── Logout ── */}
        <div className={cn("border-t border-border/40 py-3", show ? "px-3" : "px-2")}>
          <button
            className={cn(
              "flex items-center gap-3 rounded-md w-full transition-colors text-muted-foreground hover:text-destructive hover:bg-destructive/10 py-2.5",
              show ? "px-3" : "px-0 justify-center",
            )}
            title={!show ? "خروج از حساب" : undefined}
          >
            <LogOut size={18} className="shrink-0" />
            {show && <span className="text-sm">خروج از حساب</span>}
          </button>
        </div>

        {/* ── Collapse toggle button (desktop only) ── */}
        <button
          onClick={toggleCollapse}
          className={cn(
            "absolute -left-3.5 top-20 z-30",
            "w-7 h-7 rounded-full border border-border/60 bg-card shadow-md",
            "flex items-center justify-center",
            "text-muted-foreground hover:text-primary hover:border-primary/50 transition-colors",
            "hidden lg:flex",
          )}
          title={collapsed ? "بازکردن منو" : "بستن منو"}
        >
          {collapsed ? (
            <ChevronLeft size={14} />
          ) : (
            <ChevronRight size={14} />
          )}
        </button>
      </div>
    );
  };

  const sidebarW = collapsed ? "lg:w-16" : "lg:w-64";
  const contentMr = collapsed ? "lg:mr-16" : "lg:mr-64";

  return (
    <div className="min-h-screen flex bg-background text-foreground selection:bg-primary/30">
      {/* ── Desktop Sidebar ── */}
      <aside
        className={cn(
          "hidden lg:flex flex-col fixed top-0 right-0 h-full z-20 transition-all duration-300",
          sidebarW,
        )}
      >
        <SidebarContent />
      </aside>

      {/* ── Main content ── */}
      <div
        className={cn(
          "flex-1 flex flex-col transition-all duration-300",
          contentMr,
        )}
      >
        {/* ── Topbar ── */}
        <header className="sticky top-0 z-10 bg-background/85 backdrop-blur-lg border-b border-border/60 px-4 lg:px-6 h-14 flex items-center justify-between">
          {/* Mobile hamburger */}
          <div className="flex items-center gap-3 lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="p-0 w-64">
                <SidebarContent forceExpanded />
              </SheetContent>
            </Sheet>
            <span className="text-lg font-black text-primary tracking-tight">
              PlaySyncer
            </span>
          </div>

          {/* Right controls (in RTL, mr-auto pushes to the left visually) */}
          <div className="flex items-center gap-1 mr-auto">
            {/* Theme toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-md"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title={theme === "dark" ? "تم روشن" : "تم تاریک"}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            {/* Notification bell */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-md relative"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-destructive border border-background" />
            </Button>

            {/* Divider + Admin info */}
            <div className="flex items-center gap-2.5 border-r border-border/60 pr-3 mr-1">
              <div className="text-left hidden sm:block">
                {isLoading ? (
                  <>
                    <Skeleton className="h-3.5 w-20 mb-1" />
                    <Skeleton className="h-3 w-14" />
                  </>
                ) : (
                  <>
                    <p className="text-sm font-semibold leading-tight">
                      {admin?.firstName} {admin?.lastName}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      {admin?.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN"}
                    </p>
                  </>
                )}
              </div>
              <Avatar className="h-8 w-8 border border-primary/25 ring-1 ring-primary/10">
                <AvatarFallback className="bg-primary/15 text-primary text-xs font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>

        {/* ── Page content ── */}
        <main className="flex-1 p-4 lg:p-7 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
