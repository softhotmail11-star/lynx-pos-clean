import { createFileRoute, Link } from "@tanstack/react-router";
import { useStore, currentUser } from "@/lib/store";
import {
  ShoppingCart, Settings, Users, BookOpen, FileBarChart, Power, Languages,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { setLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/app/dashboard")({ component: Dashboard });

const TILES = [
  { to: "/app/pos", label: "POS Screen", icon: ShoppingCart, desc: "Open the cashier", color: "from-emerald-500 to-teal-600" },
  { to: "/app/settings/general", label: "General Settings", icon: Settings, desc: "Company, currency, printers", color: "from-blue-500 to-indigo-600" },
  { to: "/app/settings/users", label: "User Settings", icon: Users, desc: "Users & permissions", color: "from-purple-500 to-fuchsia-600" },
  { to: "/app/settings/menu", label: "Menu Settings", icon: BookOpen, desc: "Items & categories", color: "from-pink-500 to-rose-600" },
  { to: "/app/reports", label: "Reports", icon: FileBarChart, desc: "Sales, profit, top items", color: "from-cyan-500 to-sky-600" },
  { to: "/app/eod", label: "End of Day", icon: Power, desc: "Close the day", color: "from-red-500 to-rose-700" },
];

export default function Dashboard() {
  const company = useStore(s => s.settings.company);
  const invoices = useStore(s => s.invoices);
  const me = useStore(currentUser);
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const today = invoices.filter(i => !i.voided && i.date.startsWith(todayPrefix));
  const totalUSD = today.reduce((a, b) => a + b.total, 0);
  const tiles = TILES.filter(t => t.to !== "/app/settings/users" || me?.permissions.userSettings);

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{company}</h1>
          <p className="text-muted-foreground">Welcome back. What would you like to do?</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex gap-1 items-center">
            <Languages className="size-4 text-muted-foreground mr-1" />
            <Button size="sm" variant="outline" onClick={() => setLanguage("en")}>English</Button>
            <Button size="sm" variant="outline" onClick={() => setLanguage("ar")}>العربية</Button>
            <Button size="sm" variant="outline" onClick={() => setLanguage("fr")}>Français</Button>
          </div>
          <Card className="px-5 py-3">
            <div className="text-xs text-muted-foreground">Today's sales</div>
            <div className="text-2xl font-bold">${totalUSD.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">{today.length} invoices</div>
          </Card>
        </div>
      </header>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {TILES.map(t => (
          <Link key={t.to} to={t.to} className="group">
            <Card className="p-5 h-full hover:shadow-xl hover:-translate-y-1 transition-all border-2 hover:border-primary/40">
              <div className={`size-12 rounded-xl bg-gradient-to-br ${t.color} grid place-items-center mb-4 shadow-lg`}>
                <t.icon className="size-6 text-white" />
              </div>
              <div className="font-semibold text-lg">{t.label}</div>
              <div className="text-sm text-muted-foreground">{t.desc}</div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
