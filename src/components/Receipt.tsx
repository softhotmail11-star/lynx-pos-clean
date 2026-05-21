import type { Invoice, Settings } from "@/lib/store";
import { useStore } from "@/lib/store";

export function Receipt({ invoice }: { invoice: Invoice }) {
  const settings = useStore(s => s.settings);
  return (
    <div className="receipt bg-white text-black p-4 font-mono text-xs space-y-1 border rounded">
      <div className="text-center">
        <div className="font-bold text-base">{settings.company}</div>
        {settings.phone && <div>Tel: {settings.phone}</div>}
        {settings.vat && <div>VAT: {settings.vat}</div>}
        {settings.regNumber && <div>Reg: {settings.regNumber}</div>}
      </div>
      <div className="border-t border-b border-dashed py-1 text-center">
        <div>Invoice #{invoice.number}</div>
        <div>{new Date(invoice.date).toLocaleString()}</div>
        <div>Cashier: {invoice.userName}</div>
        {invoice.tableNo && <div>Table: {invoice.tableNo}</div>}
        {invoice.customerName && <div>Customer: {invoice.customerName}</div>}
        <div className="uppercase">{invoice.type}</div>
      </div>
      <div className="space-y-0.5">
        {invoice.lines.map((l, i) => (
          <div key={i}>
            <div className="flex justify-between">
              <span>{l.name}</span>
              <span>${(l.price * l.qty * (1 - l.discount / 100)).toFixed(2)}</span>
            </div>
            <div className="text-[10px] text-gray-600">  {l.qty} x ${l.price.toFixed(2)}{l.discount > 0 ? ` (-${l.discount}%)` : ""}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-dashed pt-1 space-y-0.5">
        <Row l="Subtotal" v={`$${invoice.subtotal.toFixed(2)}`} />
        {invoice.invoiceDiscount > 0 && <Row l={`Discount ${invoice.invoiceDiscount}%`} v={`-$${(invoice.subtotal * invoice.invoiceDiscount / 100).toFixed(2)}`} />}
        <Row l={`VAT`} v={`$${invoice.vat.toFixed(2)}`} />
        <div className="flex justify-between font-bold text-sm border-t pt-1">
          <span>TOTAL</span><span>${invoice.total.toFixed(2)}</span>
        </div>
        <div className="text-right text-[11px]">{(invoice.total * settings.exchangeRate).toLocaleString()} {settings.currency2}</div>
      </div>
      {invoice.paid?.length > 0 && (
        <div className="border-t border-dashed pt-1">
          {invoice.paid.map((p, i) => <Row key={i} l={`Paid (${p.currency})`} v={p.amount.toLocaleString()} />)}
          {invoice.change && <Row l={`Change (${invoice.change.currency})`} v={invoice.change.amount.toLocaleString()} />}
        </div>
      )}
      <div className="text-center pt-2 border-t border-dashed">Thank you!</div>
    </div>
  );
}

function Row({ l, v }: { l: string; v: string }) {
  return <div className="flex justify-between"><span>{l}</span><span>{v}</span></div>;
}

export function OrderTicket({ invoice }: { invoice: Invoice }) {
  const settings = useStore(s => s.settings);
  return (
    <div className="order-ticket bg-white text-black p-4 font-mono text-xs space-y-1 border rounded">
      <div className="text-center font-bold text-base border-b-2 border-dashed pb-1">
        *** KITCHEN ORDER ***
      </div>
      <div className="text-center">
        <div>Order #{invoice.number}</div>
        <div>{new Date(invoice.date).toLocaleString()}</div>
        <div>Cashier: {invoice.userName}</div>
        {invoice.tableNo && <div className="font-bold text-sm">TABLE: {invoice.tableNo}</div>}
        {invoice.customerName && <div>Customer: {invoice.customerName}</div>}
        <div className="uppercase font-bold">{invoice.type}</div>
      </div>
      <div className="border-t-2 border-dashed pt-1 space-y-1">
        {invoice.lines.map((l, i) => (
          <div key={i} className="text-sm">
            <div className="font-bold">{l.qty} x {l.name}</div>
            {l.modifiers && l.modifiers.length > 0 && (
              <div className="pl-3 text-[11px]">
                {l.modifiers.map((m, j) => <div key={j}>+ {m.name}</div>)}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="text-center pt-2 text-[10px] border-t border-dashed">{settings.company}</div>
    </div>
  );
}

export function printReceipt() {
  window.print();
}

export async function whatsappReceipt(invoice: Invoice, phone: string, settings: Settings) {
  const { jsPDF } = await import("jspdf");
  // 80mm receipt-style PDF
  const doc = new jsPDF({ unit: "mm", format: [80, 200] });
  let y = 6;
  const line = (t: string, opts: { bold?: boolean; center?: boolean; size?: number } = {}) => {
    doc.setFont("courier", opts.bold ? "bold" : "normal");
    doc.setFontSize(opts.size ?? 9);
    if (opts.center) doc.text(t, 40, y, { align: "center" });
    else doc.text(t, 4, y);
    y += (opts.size ?? 9) * 0.5;
  };
  line(settings.company, { bold: true, center: true, size: 12 });
  if (settings.phone) line(`Tel: ${settings.phone}`, { center: true });
  line(`Invoice #${invoice.number}`, { center: true, bold: true });
  line(new Date(invoice.date).toLocaleString(), { center: true });
  line("--------------------------------");
  invoice.lines.forEach(l => {
    line(`${l.qty}x ${l.name}`, { bold: true });
    line(`   $${l.price.toFixed(2)}${l.discount > 0 ? ` -${l.discount}%` : ""}  = $${(l.price * l.qty * (1 - l.discount / 100)).toFixed(2)}`);
  });
  line("--------------------------------");
  line(`Subtotal: $${invoice.subtotal.toFixed(2)}`);
  line(`VAT: $${invoice.vat.toFixed(2)}`);
  line(`TOTAL: $${invoice.total.toFixed(2)}`, { bold: true, size: 11 });
  line(`${(invoice.total * settings.exchangeRate).toLocaleString()} ${settings.currency2}`);
  line(" ");
  line("Thank you!", { center: true });

  const blob = doc.output("blob");
  const file = new File([blob], `invoice-${invoice.number}.pdf`, { type: "application/pdf" });
  const nav = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean; share?: (data: ShareData & { files?: File[] }) => Promise<void> };

  // Prefer native share with file → pick WhatsApp and the contact in the share sheet (mobile)
  if (nav.canShare && nav.canShare({ files: [file] }) && nav.share) {
    try {
      await nav.share({ files: [file], title: `Invoice #${invoice.number}`, text: `Invoice #${invoice.number} - ${settings.company}` });
      return;
    } catch { /* user cancelled or unsupported - fallthrough */ }
  }
  // Fallback (desktop): wa.me cannot attach files via URL. Open chat with the number so user pastes/attaches.
  const cleanPhone = (phone || "").replace(/\D/g, "");
  const msg = `*${settings.company}*\nInvoice #${invoice.number}\nTotal: $${invoice.total.toFixed(2)}`;
  const waUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, "_blank");
}
