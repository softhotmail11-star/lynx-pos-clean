import { createFileRoute } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Printer, Send } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/app/reports")({ component: Reports });

const REPORTS = [
  { id: "sales", label: "Sales by Item" },
  { id: "profit", label: "Profit by Item" },
  { id: "top", label: "Top Selling Items" },
  { id: "customers", label: "Customers (with phones)" },
  { id: "byBranch", label: "Sales by Branch" },
  { id: "byUser", label: "Sales by Cashier" },
  { id: "voided", label: "Voided Invoices" },
];

export default function Reports() {
  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);
  const [report, setReport] = useState("sales");

  const settings = useStore(s => s.settings);
  const invoices = useStore(s => s.invoices);
  const items = useStore(s => s.items);
  const customers = useStore(s => s.customers);
  const users = useStore(s => s.users);
  const branches = settings.branches;

  const inRange = useMemo(() => invoices.filter(i => i.date >= from && i.date <= to + "T23:59"), [invoices, from, to]);

  function rows(): { col: string; vals: (string | number)[] }[] {
    if (report === "sales" || report === "profit") {
      const map = new Map<string, { name: string; qty: number; revenue: number; cost: number }>();
      inRange.filter(i => !i.voided).forEach(inv => inv.lines.forEach(l => {
        const it = items.find(x => x.id === l.itemId);
        const r = map.get(l.itemId) || { name: l.name, qty: 0, revenue: 0, cost: 0 };
        r.qty += l.qty; r.revenue += l.price * l.qty * (1 - l.discount / 100);
        r.cost += (it?.cost || 0) * l.qty;
        map.set(l.itemId, r);
      }));
      const arr = Array.from(map.values());
      if (report === "profit") arr.sort((a, b) => (b.revenue - b.cost) - (a.revenue - a.cost));
      else arr.sort((a, b) => b.revenue - a.revenue);
      return arr.map(r => ({ col: r.name, vals: [r.qty, `$${r.revenue.toFixed(2)}`, `$${r.cost.toFixed(2)}`, `$${(r.revenue - r.cost).toFixed(2)}`] }));
    }
    if (report === "top") {
      const map = new Map<string, { name: string; qty: number }>();
      inRange.filter(i => !i.voided).forEach(inv => inv.lines.forEach(l => {
        const r = map.get(l.itemId) || { name: l.name, qty: 0 };
        r.qty += l.qty; map.set(l.itemId, r);
      }));
      return Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, 20).map(r => ({ col: r.name, vals: [r.qty] }));
    }
    if (report === "customers") {
      const branchMap = new Map<string, Set<string>>();
      inRange.forEach(i => { if (i.customerName) {
        const set = branchMap.get(i.branchId) || new Set();
        set.add(i.customerName); branchMap.set(i.branchId, set);
      }});
      return customers.map(c => ({ col: c.name, vals: [c.phone, c.address] }));
    }
    if (report === "byBranch") {
      return branches.map(b => {
        const sub = inRange.filter(i => i.branchId === b.id && !i.voided);
        return { col: b.name, vals: [sub.length, `$${sub.reduce((a, x) => a + x.total, 0).toFixed(2)}`] };
      });
    }
    if (report === "byUser") {
      return users.map(u => {
        const sub = inRange.filter(i => i.userId === u.id && !i.voided);
        return { col: u.name, vals: [sub.length, `$${sub.reduce((a, x) => a + x.total, 0).toFixed(2)}`] };
      });
    }
    if (report === "voided") {
      return inRange.filter(i => i.voided).map(i => ({ col: `#${i.number}`, vals: [new Date(i.date).toLocaleString(), i.userName, `$${i.total.toFixed(2)}`] }));
    }
    return [];
  }
  const data = rows();
  const headers = useMemo(() => {
    if (report === "sales" || report === "profit") return ["Item", "Qty", "Revenue", "Cost", "Profit"];
    if (report === "top") return ["Item", "Qty Sold"];
    if (report === "customers") return ["Name", "Phone", "Address"];
    if (report === "byBranch" || report === "byUser") return [report === "byBranch" ? "Branch" : "Cashier", "Invoices", "Total"];
    if (report === "voided") return ["#", "Date", "User", "Amount"];
    return [];
  }, [report]);

  function sendWhatsapp() {
    const phone = prompt("WhatsApp phone (with country code):", "");
    if (!phone) return;
    const text = [`*${REPORTS.find(r => r.id === report)?.label}*`, `${from} → ${to}`, "",
      ...data.map(r => `${r.col}: ${r.vals.join(" | ")}`)].join("\n");
    window.open(`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <h1 className="text-3xl font-bold">Reports</h1>
      <Card className="p-4 grid sm:grid-cols-4 gap-3 no-print">
        <div><Label className="text-xs">From</Label><Input type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
        <div><Label className="text-xs">To</Label><Input type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
        <div className="sm:col-span-2"><Label className="text-xs">Report</Label>
          <Select value={report} onValueChange={setReport}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{REPORTS.map(r => <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </Card>

      <div className="receipt">
        <Card className="overflow-hidden">
          <div className="p-4 border-b bg-muted/30">
            <div className="font-bold">{settings.company} — {REPORTS.find(r => r.id === report)?.label}</div>
            <div className="text-xs text-muted-foreground">{from} → {to}</div>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-muted/50"><tr>{headers.map(h => <th key={h} className="text-left p-2">{h}</th>)}</tr></thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2 font-medium">{r.col}</td>
                  {r.vals.map((v, j) => <td key={j} className="p-2">{v}</td>)}
                </tr>
              ))}
              {data.length === 0 && <tr><td colSpan={headers.length} className="p-8 text-center text-muted-foreground">No data</td></tr>}
            </tbody>
          </table>
        </Card>
      </div>

      <div className="flex gap-2 no-print">
        <Button onClick={() => window.print()}><Printer className="size-4" /> Print Receipt</Button>
        <Button variant="outline" onClick={sendWhatsapp}><Send className="size-4" /> WhatsApp</Button>
      </div>
    </div>
  );
}
