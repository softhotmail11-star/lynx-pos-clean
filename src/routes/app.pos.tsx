import { createFileRoute } from "@tanstack/react-router";
import { actions, useStore, currentUser, type CartLine, type OrderType } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Plus, Minus, Trash2, Search, Percent, Ban, Printer, Send, Truck, UtensilsCrossed,
  ShoppingBag, DollarSign, History, Save,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Receipt, OrderTicket, printReceipt, whatsappReceipt } from "@/components/Receipt";

export const Route = createFileRoute("/app/pos")({ component: POS });

const TABLES = Array.from({ length: 16 }, (_, i) => i + 1);

export default function POS() {
  const user = useStore(currentUser);
  const items = useStore(s => s.items);
  const categories = useStore(s => s.categories);
  const settings = useStore(s => s.settings);
  const occupied = useStore(s => s.occupiedTables);
  const tableOrders = useStore(s => s.tableOrders);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [orderType, setOrderType] = useState<OrderType>("retail");
  const [tableNo, setTableNo] = useState<number | undefined>();
  const [closingTable, setClosingTable] = useState(false);
  const [customer, setCustomer] = useState<{ name: string; phone: string; address: string } | undefined>();
  const [invDiscount, setInvDiscount] = useState(0);
  const [showPay, setShowPay] = useState(false);
  const [showTables, setShowTables] = useState(false);
  const [showDelivery, setShowDelivery] = useState(false);
  const [lastInvoiceId, setLastInvoiceId] = useState<string | null>(null);
  const lastInvoice = useStore(s => s.invoices.find(i => i.id === lastInvoiceId));
  const allInvoices = useStore(s => s.invoices);
  const [showHistory, setShowHistory] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  if (!user) return null;
  const isRestaurant = user.posType === "R";
  const perms = user.permissions;

  const filtered = useMemo(() => {
    return items.filter(i =>
      (!activeCat || i.categoryId === activeCat) &&
      (!search || i.name.toLowerCase().includes(search.toLowerCase()) || i.barcode === search)
    );
  }, [items, activeCat, search]);

  const subtotal = cart.reduce((a, l) => a + l.price * l.qty * (1 - l.discount / 100), 0);
  const afterInvDisc = subtotal * (1 - invDiscount / 100);
  const vat = cart.reduce((a, l) => {
    const it = items.find(i => i.id === l.itemId);
    if (!it?.vatable) return a;
    return a + l.price * l.qty * (1 - l.discount / 100) * (settings.vatPercent / 100);
  }, 0);
  const total = afterInvDisc + vat;

  function addToCart(itemId: string) {
    const it = items.find(i => i.id === itemId);
    if (!it) return;
    setCart(prev => {
      const ex = prev.find(l => l.itemId === itemId);
      if (ex) return prev.map(l => l.itemId === itemId ? { ...l, qty: l.qty + 1 } : l);
      return [...prev, { itemId, name: it.name, price: it.price, qty: 1, discount: 0 }];
    });
  }
  function changeQty(itemId: string, d: number) {
    setCart(prev => prev.flatMap(l => {
      if (l.itemId !== itemId) return [l];
      const nq = l.qty + d;
      return nq <= 0 ? [] : [{ ...l, qty: nq }];
    }));
  }
  function applyLineDiscount(itemId: string) {
    if (!perms.discount) return toast.error("No permission");
    const v = prompt("Discount % for this item:");
    const n = Math.min(100, Math.max(0, parseFloat(v || "0") || 0));
    setCart(prev => prev.map(l => l.itemId === itemId ? { ...l, discount: n } : l));
  }
  function applyInvDiscount() {
    if (!perms.discount) return toast.error("No permission");
    const v = prompt("Invoice discount %:", String(invDiscount));
    setInvDiscount(Math.min(100, Math.max(0, parseFloat(v || "0") || 0)));
  }
  function changePrice(itemId: string) {
    if (!perms.changePrice) return toast.error("No permission");
    const l = cart.find(c => c.itemId === itemId); if (!l) return;
    const v = prompt("New price:", String(l.price));
    const n = parseFloat(v || ""); if (isNaN(n)) return;
    setCart(prev => prev.map(x => x.itemId === itemId ? { ...x, price: n } : x));
  }
  function clearOrder() {
    setCart([]); setInvDiscount(0); setOrderType("retail");
    setTableNo(undefined); setCustomer(undefined); setClosingTable(false);
    setEditingId(null);
  }
  function loadInvoiceForEdit(invId: string) {
    const inv = allInvoices.find(i => i.id === invId);
    if (!inv) return;
    if (inv.voided) return toast.error("Invoice is voided");
    setCart(inv.lines.map(l => ({ ...l })));
    setInvDiscount(inv.invoiceDiscount);
    setOrderType(inv.type);
    setTableNo(inv.tableNo);
    setCustomer(inv.customerName ? { name: inv.customerName, phone: "", address: "" } : undefined);
    setEditingId(invId);
    setClosingTable(false);
    setShowHistory(false);
    toast.success(`Editing invoice #${inv.number}`);
  }
  function saveEdits() {
    if (!editingId) return;
    actions.updateInvoice(editingId, {
      lines: cart, invoiceDiscount: invDiscount, subtotal, vat, total,
    });
    toast.success("Invoice updated");
    clearOrder();
  }
  function openDrawer() {
    if (!perms.openDrawer) return toast.error("No permission");
    toast.success("Cash drawer opened");
  }

  function startDelivery() {
    if (!perms.delivery) return toast.error("No permission");
    setShowDelivery(true);
  }
  function startDineIn() {
    if (!perms.dineIn) return toast.error("No permission");
    setShowTables(true);
  }
  function startTakeaway() {
    if (!perms.takeaway) return toast.error("No permission");
    setOrderType("takeaway"); toast.success("Takeaway order");
  }
  function pickTable(n: number) {
    const existing = tableOrders[n];
    if (existing) {
      // Reopen table - cart starts empty for NEW items only
      setCart([]);
      setInvDiscount(existing.invoiceDiscount);
      setClosingTable(true);
      setTableNo(n);
      setOrderType("dinein");
      setShowTables(false);
      toast.success(`Table ${n} reopened — add items to send, or press DONE to close`);
      return;
    }
    setCart([]); setInvDiscount(0);
    setTableNo(n); setOrderType("dinein"); setClosingTable(false);
    actions.occupyTable(n); setShowTables(false);
    toast.success(`Table ${n} opened`);
  }

  function handleDone() {
    if (orderType === "dinein" && tableNo) {
      const existing = tableOrders[tableNo];
      // If there are new items in cart, send them (merge with existing)
      if (cart.length > 0) {
        const merged: CartLine[] = [...(existing?.lines || [])];
        cart.forEach(nl => {
          const idx = merged.findIndex(m => m.itemId === nl.itemId && m.price === nl.price && m.discount === nl.discount);
          if (idx >= 0) merged[idx] = { ...merged[idx], qty: merged[idx].qty + nl.qty };
          else merged.push(nl);
        });
        actions.saveTableOrder(tableNo, merged, invDiscount);
        toast.success(`Order sent to Table ${tableNo}`);
        clearOrder();
        return;
      }
      // No new items + reopened table => close & pay using existing order
      if (closingTable && existing) {
        setCart(existing.lines);
        setShowPay(true);
        return;
      }
    }
    setShowPay(true);
  }

  return (
    <div className="h-screen flex flex-col bg-muted/30">
      {/* Top bar */}
      <div className="bg-card border-b p-3 flex items-center gap-2 flex-wrap no-print">
        <div className="font-bold text-lg mr-2">{isRestaurant ? "Restaurant POS" : "Supermarket POS"}</div>
        <Button size="sm" variant={orderType === "retail" ? "default" : "outline"} onClick={() => { setOrderType("retail"); setTableNo(undefined); setCustomer(undefined); }}><ShoppingBag className="size-4" /> Retail</Button>
        <Button size="sm" variant={orderType === "dinein" ? "default" : "outline"} onClick={startDineIn}><UtensilsCrossed className="size-4" /> Dine In{tableNo ? ` (T${tableNo})` : ""}</Button>
        <Button size="sm" variant={orderType === "takeaway" ? "default" : "outline"} onClick={startTakeaway}>Takeaway</Button>
        <Button size="sm" variant={orderType === "delivery" ? "default" : "outline"} onClick={startDelivery}><Truck className="size-4" /> Delivery{customer ? ` (${customer.name})` : ""}</Button>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setShowHistory(true)}><History className="size-4" /> Previous Invoices</Button>
          <Button size="sm" variant="outline" onClick={openDrawer}><DollarSign className="size-4" /> Drawer</Button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-3 p-3 overflow-hidden">
        {/* Left: items */}
        <div className="flex flex-col gap-3 min-h-0">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input placeholder="Search by name or scan barcode..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-11" autoFocus />
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <Button size="sm" variant={!activeCat ? "default" : "outline"} onClick={() => setActiveCat(null)}>All</Button>
            {categories.map(c => (
              <Button key={c.id} size="sm" variant={activeCat === c.id ? "default" : "outline"} onClick={() => setActiveCat(c.id)} style={activeCat === c.id ? { background: c.color, borderColor: c.color } : { borderColor: c.color }}>
                {c.name}
              </Button>
            ))}
          </div>
          <div className="flex-1 overflow-auto">
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-7 gap-2">
              {filtered.map(it => (
                <button
                  key={it.id}
                  onClick={() => addToCart(it.id)}
                  className="relative aspect-square rounded-lg p-2 text-left text-white shadow hover:scale-[1.03] active:scale-95 transition-transform flex flex-col justify-between overflow-hidden"
                  style={it.image
                    ? { backgroundImage: `url(${it.image})`, backgroundSize: "cover", backgroundPosition: "center" }
                    : { background: it.color }}
                >
                  {it.image && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />}
                  <div className="relative font-semibold text-xs leading-tight line-clamp-2 drop-shadow">{it.name}</div>
                  <div className="relative">
                    <div className="text-sm font-bold drop-shadow">${it.price.toFixed(2)}</div>
                    <div className="text-[9px] opacity-90">Stock: {it.qty}</div>
                  </div>
                </button>
              ))}
              {filtered.length === 0 && (
                <div className="col-span-full text-center text-muted-foreground py-12">No items match</div>
              )}
            </div>
          </div>
        </div>

        {/* Right: cart */}
        <Card className="flex flex-col overflow-hidden">
          <div className="p-3 border-b bg-muted/40">
            <div className="text-sm text-muted-foreground">
              {editingId ? <span className="text-warning font-semibold">Editing Invoice #{allInvoices.find(i => i.id === editingId)?.number}</span> : <>Order #{useStore(s => s.invoiceCounter)}</>}
            </div>
            {customer && <div className="text-sm"><b>{customer.name}</b> · {customer.phone}</div>}
            {tableNo && <div className="text-sm">Table {tableNo}</div>}
          </div>
          <div className="flex-1 overflow-auto">
            {cart.length === 0 ? (
              <div className="text-center text-muted-foreground py-12 text-sm">Cart is empty</div>
            ) : cart.map(l => (
              <div key={l.itemId} className="p-3 border-b">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="font-medium text-sm">{l.name}</div>
                    <div className="text-xs text-muted-foreground">${l.price.toFixed(2)} ea {l.discount > 0 && <span className="text-success">-{l.discount}%</span>}</div>
                  </div>
                  <div className="font-semibold">${(l.price * l.qty * (1 - l.discount / 100)).toFixed(2)}</div>
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <Button size="icon" variant="outline" className="size-7" onClick={() => changeQty(l.itemId, -1)}><Minus className="size-3" /></Button>
                  <span className="w-10 text-center font-semibold">{l.qty}</span>
                  <Button size="icon" variant="outline" className="size-7" onClick={() => changeQty(l.itemId, 1)}><Plus className="size-3" /></Button>
                  <div className="ml-auto flex gap-1">
                    <Button size="icon" variant="ghost" className="size-7" onClick={() => applyLineDiscount(l.itemId)}><Percent className="size-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="size-7" onClick={() => changePrice(l.itemId)}><DollarSign className="size-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="size-7" onClick={() => setCart(p => p.filter(x => x.itemId !== l.itemId))}><Trash2 className="size-3.5" /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="p-3 border-t space-y-1.5 bg-muted/20">
            <Row label="Subtotal" value={`$${subtotal.toFixed(2)}`} />
            {invDiscount > 0 && <Row label={`Inv Discount (${invDiscount}%)`} value={`-$${(subtotal - afterInvDisc).toFixed(2)}`} />}
            <Row label={`VAT (${settings.vatPercent}%)`} value={`$${vat.toFixed(2)}`} />
            <div className="flex justify-between font-bold text-xl pt-1 border-t">
              <span>TOTAL</span><span>${total.toFixed(2)}</span>
            </div>
            <div className="text-xs text-right text-muted-foreground">{(total * settings.exchangeRate).toLocaleString()} {settings.currency2}</div>
          </div>
          <div className="p-3 grid grid-cols-2 gap-2 border-t no-print">
            <Button variant="outline" onClick={applyInvDiscount}><Percent className="size-4" /> Inv Discount</Button>
            <Button variant="outline" onClick={() => clearOrder()}><Ban className="size-4" /> {editingId ? "Cancel Edit" : "Void"}</Button>
            <Button variant="outline" onClick={() => clearOrder()} className="col-span-2">Clear / Next Invoice</Button>
            {editingId ? (
              <Button size="lg" className="col-span-2 h-14 text-lg font-bold" disabled={cart.length === 0} onClick={saveEdits}>
                <Save className="size-5" /> SAVE CHANGES — ${total.toFixed(2)}
              </Button>
            ) : (
              <Button size="lg" className="col-span-2 h-14 text-lg font-bold" disabled={cart.length === 0 && !(closingTable && tableNo && tableOrders[tableNo])} onClick={handleDone}>
                {orderType === "dinein" && tableNo && cart.length > 0
                  ? `SEND ORDER → T${tableNo}`
                  : orderType === "dinein" && tableNo && closingTable
                  ? `CLOSE T${tableNo} & PAY`
                  : `DONE — $${total.toFixed(2)}`}
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* History dialog */}
      <Dialog open={showHistory} onOpenChange={setShowHistory}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Previous Invoices</DialogTitle></DialogHeader>
          <div className="max-h-[60vh] overflow-auto space-y-1">
            {(() => {
              const today = new Date().toISOString().slice(0, 10);
              const list = allInvoices.filter(i => i.date.startsWith(today)).sort((a, b) => b.number - a.number);
              if (list.length === 0) return <div className="text-sm text-muted-foreground text-center py-8">No invoices today</div>;
              return list.map(inv => (
                <button key={inv.id} onClick={() => loadInvoiceForEdit(inv.id)} disabled={inv.voided}
                  className="w-full flex items-center justify-between p-3 rounded-lg border hover:bg-accent/10 text-left disabled:opacity-50 disabled:cursor-not-allowed">
                  <div>
                    <div className="font-semibold">#{inv.number} {inv.voided && <span className="text-destructive text-xs">VOID</span>}</div>
                    <div className="text-xs text-muted-foreground">{new Date(inv.date).toLocaleTimeString()} · {inv.userName} · {inv.type}{inv.tableNo ? ` T${inv.tableNo}` : ""} · {inv.lines.length} items</div>
                  </div>
                  <div className="font-bold">${inv.total.toFixed(2)}</div>
                </button>
              ));
            })()}
          </div>
          <div className="text-xs text-muted-foreground">Tap any invoice to load it for editing.</div>
        </DialogContent>
      </Dialog>

      {/* Tables dialog */}
      <Dialog open={showTables} onOpenChange={setShowTables}>
        <DialogContent>
          <DialogHeader><DialogTitle>Select Table</DialogTitle></DialogHeader>
          <div className="grid grid-cols-4 gap-2">
            {TABLES.map(n => {
              const taken = occupied.includes(n);
              const ord = tableOrders[n];
              return (
                <button key={n} onClick={() => pickTable(n)} className={`aspect-square rounded-lg border-2 font-bold flex flex-col items-center justify-center p-1 ${taken ? "bg-destructive/15 border-destructive text-destructive hover:bg-destructive/25" : "hover:bg-primary hover:text-primary-foreground border-primary"}`}>
                  <div className="text-lg">T{n}</div>
                  {ord && <TableTimer openedAt={ord.openedAt} />}
                  {ord && <div className="text-[10px] opacity-80">{ord.lines.length} item{ord.lines.length !== 1 ? "s" : ""}</div>}
                </button>
              );
            })}
          </div>
          <div className="text-xs text-muted-foreground text-center pt-2">Tap an open (red) table to add items or close & pay</div>
        </DialogContent>
      </Dialog>

      {/* Delivery dialog */}
      <DeliveryDialog open={showDelivery} onClose={() => setShowDelivery(false)} onSelect={(c) => { setCustomer(c); setOrderType("delivery"); setShowDelivery(false); }} />

      {/* Pay dialog */}
      {showPay && (
        <PayDialog
          total={total}
          onClose={() => setShowPay(false)}
          onConfirm={(paid, change) => {
            const id = actions.saveInvoice({
              branchId: settings.branches[0].id,
              userId: user.id,
              userName: user.name,
              date: new Date().toISOString(),
              type: orderType,
              tableNo, customerId: undefined, customerName: customer?.name,
              lines: cart, invoiceDiscount: invDiscount, vat, subtotal, total, paid, change,
            });
            if (orderType === "dinein" && tableNo) actions.clearTableOrder(tableNo);
            setLastInvoiceId(id);
            setShowPay(false);
            clearOrder();
            toast.success(`Invoice saved`);
          }}
        />
      )}

      {/* Receipt for last invoice */}
      {lastInvoice && (
        <Dialog open={!!lastInvoice} onOpenChange={() => setLastInvoiceId(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Receipt #{lastInvoice.number}</DialogTitle></DialogHeader>
            {settings.printKitchenOrder && <OrderTicket invoice={lastInvoice} />}
            <Receipt invoice={lastInvoice} />
            <DialogFooter className="gap-2 sm:gap-2">
              <Button variant="outline" onClick={() => {
                const phone = prompt("WhatsApp phone (with country code):", customer?.phone || "");
                if (phone) whatsappReceipt(lastInvoice, phone, settings);
              }}><Send className="size-4" /> WhatsApp</Button>
              <Button onClick={() => printReceipt()}><Printer className="size-4" /> Print</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between text-sm"><span className="text-muted-foreground">{label}</span><span className="font-medium">{value}</span></div>;
}

function DeliveryDialog({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (c: { name: string; phone: string; address: string }) => void }) {
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [address, setAddress] = useState("");
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>Delivery Customer</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label className="text-xs">Name</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
          <div><Label className="text-xs">Phone</Label><Input value={phone} onChange={e => setPhone(e.target.value)} /></div>
          <div><Label className="text-xs">Address</Label><Input value={address} onChange={e => setAddress(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { if (!name) return; actions.addCustomer({ name, phone, address }); onSelect({ name, phone, address }); }}>Select</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PayDialog({ total, onClose, onConfirm }: { total: number; onClose: () => void; onConfirm: (paid: { currency: string; amount: number }[], change?: { currency: string; amount: number }) => void }) {
  const settings = useStore(s => s.settings);
  const [currency, setCurrency] = useState<"USD" | "C2">("USD");
  const [given, setGiven] = useState("");
  const givenN = parseFloat(given) || 0;
  const totalInCurrency = currency === "USD" ? total : total * settings.exchangeRate;
  const changeAmount = givenN - totalInCurrency;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Cash Payment</DialogTitle></DialogHeader>
        <div className="text-center py-4 bg-muted/30 rounded-lg">
          <div className="text-xs text-muted-foreground">TOTAL DUE</div>
          <div className="text-3xl font-bold">{currency === "USD" ? `$${total.toFixed(2)}` : `${(total * settings.exchangeRate).toLocaleString()} ${settings.currency2}`}</div>
        </div>
        <div className="flex gap-2">
          <Button variant={currency === "USD" ? "default" : "outline"} className="flex-1" onClick={() => setCurrency("USD")}>{settings.currency1}</Button>
          <Button variant={currency === "C2" ? "default" : "outline"} className="flex-1" onClick={() => setCurrency("C2")}>{settings.currency2}</Button>
        </div>
        <div>
          <Label className="text-xs">Cash given by customer</Label>
          <Input autoFocus type="number" step="0.01" value={given} onChange={e => setGiven(e.target.value)} className="h-12 text-xl text-center font-bold" />
        </div>
        {givenN > 0 && (
          <div className={`p-4 rounded-lg text-center ${changeAmount >= 0 ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>
            <div className="text-xs">{changeAmount >= 0 ? "CHANGE TO RETURN" : "STILL OWED"}</div>
            <div className="text-2xl font-bold">{currency === "USD" ? `$${Math.abs(changeAmount).toFixed(2)}` : `${Math.abs(changeAmount).toLocaleString()} ${settings.currency2}`}</div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={changeAmount < 0} onClick={() => {
            const cur = currency === "USD" ? settings.currency1 : settings.currency2;
            onConfirm([{ currency: cur, amount: givenN }], changeAmount > 0 ? { currency: cur, amount: changeAmount } : undefined);
          }}>Confirm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TableTimer({ openedAt }: { openedAt: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const elapsed = Math.floor((Date.now() - new Date(openedAt).getTime()) / 1000);
  const h = Math.floor(elapsed / 3600);
  const m = Math.floor((elapsed % 3600) / 60);
  const s = elapsed % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return <div className="text-xs font-mono">{h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`}</div>;
}
