import { createFileRoute } from "@tanstack/react-router";
import { actions, useStore, uid } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/app/settings/general")({ component: General });

export default function General() {
  const s = useStore(x => x.settings);
  const [branchName, setBranchName] = useState("");
  const [ktName, setKtName] = useState("");

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-5xl">
      <h1 className="text-3xl font-bold">General Settings</h1>

      <Card className="p-6 space-y-4">
        <h2 className="font-semibold text-lg">Company</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Company Name"><Input value={s.company} onChange={e => actions.updateSettings({ company: e.target.value })} /></Field>
          <Field label="Phone Number"><Input value={s.phone} onChange={e => actions.updateSettings({ phone: e.target.value })} /></Field>
          <Field label="VAT Number"><Input value={s.vat} onChange={e => actions.updateSettings({ vat: e.target.value })} /></Field>
          <Field label="Registration Number"><Input value={s.regNumber} onChange={e => actions.updateSettings({ regNumber: e.target.value })} /></Field>
          <Field label="VAT %"><Input type="number" value={s.vatPercent} onChange={e => actions.updateSettings({ vatPercent: +e.target.value })} /></Field>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-semibold text-lg">Branches</h2>
        <div className="space-y-2">
          {s.branches.map((b, i) => (
            <div key={b.id} className="flex items-center gap-2 p-2 rounded-md border">
              <span className="text-sm text-muted-foreground w-12">#{i + 1}</span>
              <Input value={b.name} onChange={e => actions.updateSettings({ branches: s.branches.map(x => x.id === b.id ? { ...x, name: e.target.value } : x) })} />
              {s.branches.length > 1 && (
                <Button size="icon" variant="ghost" onClick={() => actions.updateSettings({ branches: s.branches.filter(x => x.id !== b.id) })}>
                  <Trash2 className="size-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Input placeholder="New branch name" value={branchName} onChange={e => setBranchName(e.target.value)} />
          <Button onClick={() => { if (branchName) { actions.updateSettings({ branches: [...s.branches, { id: uid(), name: branchName }] }); setBranchName(""); } }}>
            <Plus className="size-4" /> Add Branch
          </Button>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-semibold text-lg">Currency</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Currency 1 (Primary)"><Input value={s.currency1} onChange={e => actions.updateSettings({ currency1: e.target.value })} /></Field>
          <Field label="Currency 2 (Secondary)">
            <Select value={s.currency2} onValueChange={v => actions.updateSettings({ currency2: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="LL">LL (Lebanese Pound)</SelectItem>
                <SelectItem value="GNF">GNF (Guinean Franc)</SelectItem>
                <SelectItem value="CFA">CFA (West African Franc)</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label={`1 ${s.currency1} = ? ${s.currency2}`}>
            <Input type="number" value={s.exchangeRate} onChange={e => actions.updateSettings({ exchangeRate: +e.target.value })} />
          </Field>
        </div>
        <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
          <div>
            <div className="font-medium">Decimal cash amounts</div>
            <div className="text-xs text-muted-foreground">Round to whole number when off</div>
          </div>
          <Switch checked={s.decimalCash} onCheckedChange={v => actions.updateSettings({ decimalCash: v })} />
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-semibold text-lg">Access Control</h2>
        <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
          <div>
            <div className="font-medium">Allow access to User Settings</div>
            <div className="text-xs text-muted-foreground">When off, no one can open the User Settings page</div>
          </div>
          <Switch checked={s.allowUserSettings ?? true} onCheckedChange={v => actions.updateSettings({ allowUserSettings: v })} />
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-semibold text-lg">Printers</h2>
        <Field label="Default Printer (label only)"><Input value={s.defaultPrinter} onChange={e => actions.updateSettings({ defaultPrinter: e.target.value })} placeholder="e.g. XPrinter XP-80" /></Field>
        <div className="text-xs text-muted-foreground p-3 rounded-md bg-muted/40 border">
          <b>How to choose your receipt printer:</b> when you press Print on any report or receipt,
          your browser will open the print dialog. In that dialog, select your receipt printer
          (e.g. XPrinter, Epson, Star) from the <b>Destination</b> list and click Save as default
          in your browser. All future prints will go to that printer automatically. Pages are
          formatted at <b>80mm</b> for receipt rolls.
        </div>
        <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
          <div>
            <div className="font-medium">Print kitchen order with invoice</div>
            <div className="text-xs text-muted-foreground">When ON, printing an invoice also prints a kitchen order ticket. When OFF, only the invoice prints.</div>
          </div>
          <Switch checked={s.printKitchenOrder ?? false} onCheckedChange={v => actions.updateSettings({ printKitchenOrder: v })} />
        </div>
        <div>
          <Label>Kitchen Printers</Label>
          <div className="space-y-2 mt-2">
            {s.kitchenPrinters.map(k => (
              <div key={k.id} className="flex items-center gap-2 p-2 rounded-md border">
                <Input value={k.name} onChange={e => actions.updateSettings({ kitchenPrinters: s.kitchenPrinters.map(x => x.id === k.id ? { ...x, name: e.target.value } : x) })} />
                <Button size="icon" variant="ghost" onClick={() => actions.updateSettings({ kitchenPrinters: s.kitchenPrinters.filter(x => x.id !== k.id) })}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-2">
            <Input placeholder="e.g. KT2" value={ktName} onChange={e => setKtName(e.target.value)} />
            <Button onClick={() => { if (ktName) { actions.updateSettings({ kitchenPrinters: [...s.kitchenPrinters, { id: uid(), name: ktName }] }); setKtName(""); } }}>
              <Plus className="size-4" /> Add Kitchen Printer
            </Button>
          </div>
        </div>
      </Card>

      <Button size="lg" onClick={() => toast.success("Settings saved")}>Save All</Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
