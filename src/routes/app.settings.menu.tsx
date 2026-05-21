import { createFileRoute } from "@tanstack/react-router";
import { actions, useStore, type Item, type Category } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/settings/menu")({ component: Menu });

const COLORS = ["#ef4444","#f97316","#f59e0b","#eab308","#84cc16","#22c55e","#10b981","#14b8a6","#06b6d4","#0ea5e9","#3b82f6","#6366f1","#8b5cf6","#a855f7","#d946ef","#ec4899"];

export default function Menu() {
  const cats = useStore(s => s.categories);
  const items = useStore(s => s.items);
  const [tab, setTab] = useState<"items" | "categories">("items");
  const [newCat, setNewCat] = useState<Partial<Category>>({ name: "", color: COLORS[0] });
  const [editing, setEditing] = useState<Item | null>(null);

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-6xl">
      <h1 className="text-3xl font-bold">Menu Settings</h1>
      <div className="flex gap-2">
        <Button variant={tab === "items" ? "default" : "outline"} onClick={() => setTab("items")}>Items</Button>
        <Button variant={tab === "categories" ? "default" : "outline"} onClick={() => setTab("categories")}>Categories</Button>
      </div>

      {tab === "categories" && (
        <Card className="p-6 space-y-4">
          <div className="flex items-end gap-2 flex-wrap">
            <div className="flex-1 min-w-[200px] space-y-1.5">
              <Label className="text-xs">Category name</Label>
              <Input value={newCat.name} onChange={e => setNewCat({ ...newCat, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Color</Label>
              <div className="flex gap-1">
                {COLORS.slice(0, 8).map(c => (
                  <button key={c} className={`size-7 rounded ${newCat.color === c ? "ring-2 ring-offset-2 ring-primary" : ""}`} style={{ background: c }} onClick={() => setNewCat({ ...newCat, color: c })} />
                ))}
              </div>
            </div>
            <Button onClick={() => { if (newCat.name) { actions.addCategory({ name: newCat.name, color: newCat.color! }); setNewCat({ name: "", color: COLORS[0] }); } }}>
              <Plus className="size-4" /> Add
            </Button>
          </div>
          <div className="grid sm:grid-cols-3 gap-2">
            {cats.map(c => (
              <div key={c.id} className="flex items-center gap-2 p-3 rounded-md border">
                <div className="size-6 rounded" style={{ background: c.color }} />
                <span className="flex-1 font-medium">{c.name}</span>
                <Button size="icon" variant="ghost" onClick={() => actions.deleteCategory(c.id)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "items" && (
        <>
          <Button onClick={() => setEditing({ id: "", name: "", categoryId: cats[0]?.id || "", color: COLORS[0], price: 0, cost: 0, qty: 0, vatable: true })}>
            <Plus className="size-4" /> New Item
          </Button>
          <Card className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">Color</th>
                  <th className="text-left p-3">Name</th>
                  <th className="text-left p-3">Category</th>
                  <th className="text-right p-3">Price</th>
                  <th className="text-right p-3">Cost</th>
                  <th className="text-right p-3">Qty</th>
                  <th className="text-center p-3">VAT</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {items.map(i => (
                  <tr key={i.id} className="border-t hover:bg-muted/30">
                    <td className="p-3"><div className="size-5 rounded" style={{ background: i.color }} /></td>
                    <td className="p-3 font-medium">{i.name}</td>
                    <td className="p-3 text-muted-foreground">{cats.find(c => c.id === i.categoryId)?.name || "—"}</td>
                    <td className="p-3 text-right">${i.price.toFixed(2)}</td>
                    <td className="p-3 text-right text-muted-foreground">${i.cost.toFixed(2)}</td>
                    <td className="p-3 text-right">{i.qty}</td>
                    <td className="p-3 text-center">{i.vatable ? "✓" : ""}</td>
                    <td className="p-3 text-right">
                      <Button size="icon" variant="ghost" onClick={() => setEditing(i)}><Pencil className="size-4" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {editing && (
        <Card className="p-6 space-y-4 border-primary/40 border-2 fixed inset-4 z-50 overflow-auto sm:relative sm:inset-auto">
          <h2 className="font-semibold text-lg">{editing.id ? "Edit Item" : "New Item"}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Name"><Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Category">
              <Select value={editing.categoryId} onValueChange={v => setEditing({ ...editing, categoryId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{cats.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Price"><Input type="number" step="0.01" value={editing.price} onChange={e => setEditing({ ...editing, price: +e.target.value })} /></Field>
            <Field label="Cost"><Input type="number" step="0.01" value={editing.cost} onChange={e => setEditing({ ...editing, cost: +e.target.value })} /></Field>
            <Field label="Quantity"><Input type="number" value={editing.qty} onChange={e => setEditing({ ...editing, qty: +e.target.value })} /></Field>
            <Field label="Brand"><Input value={editing.brand || ""} onChange={e => setEditing({ ...editing, brand: e.target.value })} /></Field>
            <Field label="Size"><Input value={editing.size || ""} onChange={e => setEditing({ ...editing, size: e.target.value })} /></Field>
            <Field label="Barcode"><Input value={editing.barcode || ""} onChange={e => setEditing({ ...editing, barcode: e.target.value })} /></Field>
          </div>
          <div>
            <Label className="text-xs">Picture</Label>
            <div className="flex items-center gap-3 mt-1">
              {editing.image ? (
                <img src={editing.image} alt="" className="size-20 rounded object-cover border" />
              ) : (
                <div className="size-20 rounded border bg-muted grid place-items-center text-xs text-muted-foreground">No image</div>
              )}
              <div className="flex flex-col gap-2">
                <Input
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    const f = e.target.files?.[0]; if (!f) return;
                    if (f.size > 2 * 1024 * 1024) return toast.error("Max 2 MB");
                    const reader = new FileReader();
                    reader.onload = () => setEditing({ ...editing, image: reader.result as string });
                    reader.readAsDataURL(f);
                  }}
                />
                {editing.image && (
                  <Button type="button" variant="outline" size="sm" onClick={() => setEditing({ ...editing, image: undefined })}>Remove image</Button>
                )}
              </div>
            </div>
          </div>
          <div>
            <Label className="text-xs">Color (used when no picture)</Label>
            <div className="flex gap-1 flex-wrap mt-1">
              {COLORS.map(c => (
                <button key={c} type="button" className={`size-7 rounded ${editing.color === c ? "ring-2 ring-offset-2 ring-primary" : ""}`} style={{ background: c }} onClick={() => setEditing({ ...editing, color: c })} />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between p-3 rounded-md border">
            <span className="text-sm font-medium">VAT applicable</span>
            <Switch checked={editing.vatable} onCheckedChange={v => setEditing({ ...editing, vatable: v })} />
          </div>
          <div className="flex justify-between">
            <div>
              {editing.id && <Button variant="destructive" onClick={() => { actions.deleteItem(editing.id); setEditing(null); }}><Trash2 className="size-4" /> Delete</Button>}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={() => {
                if (!editing.name) return toast.error("Name required");
                if (editing.id) actions.updateItem(editing.id, editing);
                else actions.addItem(editing);
                setEditing(null);
                toast.success("Saved");
              }}>Save</Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label className="text-xs">{label}</Label>{children}</div>;
}
