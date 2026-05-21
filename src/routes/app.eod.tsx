import { createFileRoute } from "@tanstack/react-router";
import { actions, useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Power, Printer, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/eod")({ component: EOD });

export default function EOD() {
  const day = useStore(s => s.currentDay);
  const settings = useStore(s => s.settings);
  const invoices = useStore(s => s.invoices);
  const [opening, setOpening] = useState("0");

  const dayInvoices = day ? invoices.filter(i => day.invoiceIds.includes(i.id)) : [];
  const valid = dayInvoices.filter(i => !i.voided);
  const voided = dayInvoices.filter(i => i.voided);
  const totalUSD = valid.reduce((a, i) => a + i.total, 0);
  const totalC2 = totalUSD * settings.exchangeRate;

  const itemMap = new Map<string, { name: string; qty: number; total: number }>();
  valid.forEach(inv => inv.lines.forEach(l => {
    const r = itemMap.get(l.itemId) || { name: l.name, qty: 0, total: 0 };
    r.qty += l.qty; r.total += l.price * l.qty * (1 - l.discount / 100);
    itemMap.set(l.itemId, r);
  }));
  const itemsSold = Array.from(itemMap.values()).sort((a, b) => b.qty - a.qty);

  if (!day) {
    return (
      <div className="p-6 lg:p-8 max-w-2xl space-y-6">
        <h1 className="text-3xl font-bold">End of Day</h1>
        <Card className="p-6 space-y-4">
          <h2 className="font-semibold">Start a new day</h2>
          <div><Label className="text-xs">Opening cash float ({settings.currency1})</Label>
            <Input type="number" step="0.01" value={opening} onChange={e => setOpening(e.target.value)} />
          </div>
          <Button size="lg" onClick={() => { actions.startDay(parseFloat(opening) || 0); toast.success("Day started"); }}>
            Start Day
          </Button>
        </Card>
      </div>
    );
  }

  function sendWhatsapp() {
    const phone = prompt("WhatsApp phone:", ""); if (!phone) return;
    const t = [`*End of Day - ${settings.company}*`, `Started: ${new Date(day!.startedAt).toLocaleString()}`,
      `Opening: $${day!.openingFloat.toFixed(2)}`, `Invoices: ${valid.length}`, `Voided: ${voided.length}`,
      `Total ${settings.currency1}: $${totalUSD.toFixed(2)}`, `Total ${settings.currency2}: ${totalC2.toLocaleString()}`,
      "", "Items sold:", ...itemsSold.map(i => `${i.qty}x ${i.name} - $${i.total.toFixed(2)}`)].join("\n");
    window.open(`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(t)}`, "_blank");
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-4xl">
      <div className="flex items-center justify-between flex-wrap gap-2 no-print">
        <h1 className="text-3xl font-bold">End of Day</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={sendWhatsapp}><Send className="size-4" /> WhatsApp</Button>
          <Button onClick={() => window.print()}><Printer className="size-4" /> Report</Button>
          <Button variant="destructive" onClick={() => {
            if (!confirm("Close the day? This will finalize the report. Invoice numbers will continue from the current number.")) return;
            actions.closeDay(); toast.success("Day closed.");
          }}><Power className="size-4" /> End of Day</Button>
        </div>
      </div>

      <div className="receipt">
        <Card className="p-6 space-y-4">
          <div className="text-center border-b pb-3">
            <div className="font-bold text-xl">{settings.company}</div>
            <div className="text-sm text-muted-foreground">End of Day Report</div>
            <div className="text-xs">{new Date(day.startedAt).toLocaleString()} → {new Date().toLocaleString()}</div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat label="Opening Float" value={`$${day.openingFloat.toFixed(2)}`} />
            <Stat label="Invoices" value={valid.length.toString()} />
            <Stat label="Voided" value={voided.length.toString()} variant="warn" />
            <Stat label={`Sales ${settings.currency1}`} value={`$${totalUSD.toFixed(2)}`} variant="primary" />
          </div>
          <div className="text-sm">Sales in {settings.currency2}: <b>{totalC2.toLocaleString()}</b></div>

          <div className="border-t border-dashed pt-3 space-y-1">
            <div className="font-semibold text-sm">Cash in Drawer (Total)</div>
            <div className="flex justify-between text-base">
              <span>Total {settings.currency1}</span>
              <b>${(day.openingFloat + totalUSD).toFixed(2)}</b>
            </div>
            <div className="flex justify-between text-base">
              <span>Total {settings.currency2}</span>
              <b>{((day.openingFloat + totalUSD) * settings.exchangeRate).toLocaleString()}</b>
            </div>
            <div className="text-xs text-muted-foreground">= Opening float (${day.openingFloat.toFixed(2)}) + Sales (${totalUSD.toFixed(2)})</div>
          </div>

          <div className="space-y-1">
            <h3 className="font-semibold text-sm">Items Sold</h3>
            <table className="w-full text-sm">
              <thead className="bg-muted/40"><tr><th className="text-left p-2">Item</th><th className="text-right p-2">Qty</th><th className="text-right p-2">Total</th></tr></thead>
              <tbody>
                {itemsSold.map((i, idx) => (
                  <tr key={idx} className="border-t"><td className="p-2">{i.name}</td><td className="p-2 text-right">{i.qty}</td><td className="p-2 text-right">${i.total.toFixed(2)}</td></tr>
                ))}
                {itemsSold.length === 0 && <tr><td colSpan={3} className="p-4 text-center text-muted-foreground">No sales</td></tr>}
              </tbody>
            </table>
          </div>

          {voided.length > 0 && (
            <div className="space-y-1">
              <h3 className="font-semibold text-sm text-destructive">Voided Invoices</h3>
              <ul className="text-sm">
                {voided.map(v => <li key={v.id}>#{v.number} — ${v.total.toFixed(2)} ({v.userName})</li>)}
              </ul>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value, variant }: { label: string; value: string; variant?: "primary" | "warn" }) {
  const cls = variant === "primary" ? "bg-primary/10 text-primary" : variant === "warn" ? "bg-warning/15 text-warning-foreground" : "bg-muted/40";
  return <div className={`p-3 rounded-lg ${cls}`}><div className="text-xs opacity-80">{label}</div><div className="text-xl font-bold">{value}</div></div>;
}
