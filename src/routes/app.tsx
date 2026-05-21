import { createFileRoute, Outlet, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { actions, useStore, currentUser } from "@/lib/store";
import {
  LayoutDashboard, ShoppingCart, Settings, Users, BookOpen,
  FileBarChart, Power, LogOut, Lock, CalendarCheck,
} from "lucide-react";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/app")({ component: AppLayout });

const NAV = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/pos", label: "POS Screen", icon: ShoppingCart },
  { to: "/app/settings/general", label: "General Settings", icon: Settings },
  { to: "/app/settings/users", label: "User Settings", icon: Users },
  { to: "/app/settings/menu", label: "Menu Settings", icon: BookOpen },
  { to: "/app/reports", label: "Reports", icon: FileBarChart },
  { to: "/app/eod", label: "End of Day", icon: Power },
  { to: "/app/closing-day", label: "Closing Day", icon: CalendarCheck },
] as const;

function AppLayout() {
  const navigate = useNavigate();
  const unlocked = useStore(s => s.appUnlocked);
  const userId = useStore(s => s.currentUserId);
  const path = useRouterState({ select: s => s.location.pathname });
  const user = useStore(currentUser);
  const company = useStore(s => s.settings.company);

  useEffect(() => {
    if (!unlocked || !userId) navigate({ to: "/" });
  }, [unlocked, userId, navigate]);

  if (!unlocked || !userId) return null;

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="w-60 bg-sidebar text-sidebar-foreground flex flex-col shrink-0 no-print">
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-lg bg-gradient-to-br from-primary to-accent grid place-items-center font-black text-primary-foreground">
              LX
            </div>
            <div>
              <div className="font-bold">LYNX</div>
              <div className="text-xs opacity-70 truncate max-w-[140px]">{company}</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
          {NAV.map(n => {
            const active = path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "hover:bg-sidebar-accent"
                }`}
              >
                <n.icon className="size-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-sidebar-border space-y-2 text-sm">
          <div className="px-2">
            <div className="font-semibold">{user?.name}</div>
            <div className="text-xs opacity-70">
              {user?.posType === "S" ? "Supermarket" : "Restaurant"} POS
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => actions.logoutUser()} className="flex-1 flex items-center justify-center gap-1 text-xs py-2 rounded-md bg-sidebar-accent hover:bg-sidebar-accent/70">
              <LogOut className="size-3.5" /> Switch
            </button>
            <button onClick={() => actions.lockApp()} className="flex-1 flex items-center justify-center gap-1 text-xs py-2 rounded-md bg-sidebar-accent hover:bg-sidebar-accent/70">
              <Lock className="size-3.5" /> Lock
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
      <Toaster richColors position="top-center" />
    </div>
  );
}
