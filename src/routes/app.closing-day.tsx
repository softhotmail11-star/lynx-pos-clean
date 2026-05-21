import { createFileRoute } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, Printer } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/app/closing-day")({ component: ClosingDay });

function ClosingDay() {
  const days = useStore(s => s.days);
  const invoices = useStore(s => s.invoices);
  const settings = useStore(s => s.settings);

  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(today);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [openInv, setOpenInv] = useState<string | null>(null);

  const filteredDays = useMemo(() => {
    return days.filter(d => {
      const date = d.startedAt.slice(0, 10);
      if (from && date < from) return false;
      if (to && date > to) return false;
      return true;
    }).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }, [days, from, to]);

  const grandTotal = filteredDays.reduce((sum, d) => {
    const dInv = invoices.filter(i => d.invoiceIds.includes(i.id) && !i.voided);
    return sum + dInv.reduce((a, i) => a + i.total, 0);
  }, 0);

  const invById = (id: string) => invoices.find(i => i.id === id);

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-5xl">
      <div className="flex items-center justify-between flex-wrap gap-2 no-print">
        <h1 className="text-3xl font-bold">Closing Day</h1>
        <Button onClick={() => window.print()}><Printer className="size-4" /> Print</Button>
      </div>

      <Card className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 no-print">
        <div><Label className="text-xs">From</Label><Input type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
        <div><Label className="text-xs">To</Label><Input type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
        <div className="flex items-end">
          <div className="w-full p-3 rounded-lg bg-primary/10 text-primary">
            <div className="text-xs">Grand Total ({settings.currency1})</div>
            <div className="text-xl font-bold">${grandTotal.toFixed(2)}</div>
          </div>
        </div>
      </Card>

      <div className="receipt space-y-3">
        {filteredDays.length === 0 && (
          <Card className="p-8 text-center text-muted-foreground">No closed days in this range.</Card>
        )}
        {filteredDays.map((d, idx) => {
          const key = d.startedAt + idx;
          const dInv = invoices.filter(i => d.invoiceIds.includes(i.id));
          const valid = dInv.filter(i => !i.voided);
          const total = valid.reduce((a, i) => a + i.total, 0);
          const isOpen = !!expanded[key];
          return (
            <Card key={key} className="p-4">
              <button className="w-full flex items-center justify-between gap-3" onClick={() => setExpanded(s => ({ ...s, [key]: !s[key] }))}>
                <div className="flex items-center gap-2">
                  {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                  <div className="text-left">
                    <div className="font-semibold">{new Date(d.startedAt).toLocaleString()}</div>
                    <div className="text-xs text-muted-foreground">
                      Closed: {d.closedAt ? new Date(d.closedAt).toLocaleString() : "—"} · {valid.length} invoices · {dInv.length - valid.length} voided
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">${total.toFixed(2)}</div>
                  <div className="text-xs text-muted-foreground">{(total * settings.exchangeRate).toLocaleString()} {settings.currency2}</div>
                </div>
              </button>

              {isOpen && (
                <div className="mt-4 border-t pt-3 space-y-2">
                  {dInv.length === 0 && <div className="text-sm text-muted-foreground">No invoices.</div>}
                  {dInv.map(inv => (
                    <div key={inv.id} className="border rounded-lg">
                      <button className="w-full flex items-center justify-between p-2 text-sm" onClick={() => setOpenInv(o => o === inv.id ? null : inv.id)}>
                        <div className="flex items-center gap-2">
                          {openInv === inv.id ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
                          <span className="font-mono">#{inv.number}</span>
                          <span className="text-muted-foreground">{new Date(inv.date).toLocaleTimeString()}</span>
                          <span className="text-xs">{inv.userName}</span>
                          {inv.voided && <span className="text-xs text-destructive font-semibold">VOID</span>}
                        </div>
                        <span className="font-semibold">${inv.total.toFixed(2)}</span>
                      </button>
                      {openInv === inv.id && (
                        <div className="px-3 pb-3 text-xs space-y-1 border-t">
                          <div className="flex justify-between text-muted-foreground pt-2">
                            <span>{inv.type}{inv.tableNo ? ` · Table ${inv.tableNo}` : ""}{inv.customerName ? ` · ${inv.customerName}` : ""}</span>
                            <span>Subtotal ${inv.subtotal.toFixed(2)} · VAT ${inv.vat.toFixed(2)}</span>
                          </div>
                          <table className="w-full">
                            <thead><tr className="text-left text-muted-foreground"><th>Item</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
                            <tbody>
                              {inv.lines.map((l, i) => (
                                <tr key={i} className="border-t">
                                  <td className="py-1">{l.name}</td>
                                  <td className="text-right">{l.qty}</td>
                                  <td className="text-right">${l.price.toFixed(2)}</td>
                                  <td className="text-right">${(l.price * l.qty * (1 - l.discount / 100)).toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
