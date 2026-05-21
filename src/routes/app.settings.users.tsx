import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { actions, useStore, defaultPermissions, type User, type PosType, type Permissions } from "@/lib/store";
import { useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, UserCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/settings/users")({ component: UsersPage });

const PERM_LABELS: { key: keyof Permissions; label: string }[] = [
  { key: "discount", label: "Discount" },
  { key: "changePrice", label: "Change Price" },
  { key: "dineIn", label: "Dine In" },
  { key: "takeaway", label: "Takeaway" },
  { key: "delivery", label: "Delivery" },
  { key: "void", label: "Void Invoice" },
  { key: "openDrawer", label: "Open Drawer" },
  { key: "endOfDay", label: "End of Day" },
  { key: "showReports", label: "Show Reports" },
  { key: "settings", label: "Access Settings" },
  { key: "userSettings", label: "Access User Settings" },
];

export default function UsersPage() {
  const users = useStore(s => s.users);
  const allowUserSettings = useStore(s => s.settings.allowUserSettings ?? true);
  const navigate = useNavigate();
  const allowed = allowUserSettings;
  useEffect(() => {
    if (!allowed) {
      toast.error("You don't have permission to access User Settings");
      navigate({ to: "/app/dashboard" });
    }
  }, [allowed, navigate]);
  const [editing, setEditing] = useState<User | null>(null);
  if (!allowed) return null;

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">User Settings</h1>
        <Button onClick={() => setEditing({
          id: "", name: "", password: "", posType: "S", permissions: defaultPermissions(),
        })}>
          <Plus className="size-4" /> New User
        </Button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {users.map(u => (
          <Card key={u.id} className="p-4 cursor-pointer hover:border-primary/50" onClick={() => setEditing(u)}>
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-lg bg-primary/10 grid place-items-center">
                <UserCircle className="size-6 text-primary" />
              </div>
              <div className="flex-1">
                <div className="font-semibold">{u.name}</div>
                <div className="text-xs text-muted-foreground">
                  {u.posType === "S" ? "Supermarket POS" : "Restaurant POS"}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {editing && (
        <Card className="p-6 space-y-4 border-primary/40 border-2">
          <h2 className="font-semibold text-lg">{editing.id ? "Edit User" : "New User"}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Name</Label>
              <Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Password</Label>
              <Input value={editing.password} onChange={e => setEditing({ ...editing, password: e.target.value })} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">POS Type</Label>
              <Select value={editing.posType} onValueChange={(v: PosType) => setEditing({ ...editing, posType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="S">S — Supermarket POS</SelectItem>
                  <SelectItem value="R">R — Restaurant POS</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-sm font-semibold">Permissions</Label>
            <div className="grid sm:grid-cols-2 gap-2 mt-2">
              {PERM_LABELS.map(p => (
                <div key={p.key} className="flex items-center justify-between p-2.5 rounded-md border">
                  <span className="text-sm">{p.label}</span>
                  <Switch
                    checked={editing.permissions[p.key]}
                    onCheckedChange={v => setEditing({ ...editing, permissions: { ...editing.permissions, [p.key]: v } })}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between gap-2">
            <div>
              {editing.id && (
                <Button variant="destructive" onClick={() => { actions.deleteUser(editing.id); setEditing(null); toast.success("User deleted"); }}>
                  <Trash2 className="size-4" /> Delete
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={() => {
                if (!editing.name || !editing.password) { toast.error("Name and password required"); return; }
                if (editing.id) actions.updateUser(editing.id, editing);
                else actions.addUser(editing);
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
