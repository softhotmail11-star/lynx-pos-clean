import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { actions, useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Lock, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/")({ component: Gate });

function Gate() {
  const unlocked = useStore(s => s.appUnlocked);
  const currentUserId = useStore(s => s.currentUserId);
  if (!unlocked) return <AppPasswordScreen />;
  if (!currentUserId) return <UserPickerScreen />;
  return <RedirectToApp />;
}

function RedirectToApp() {
  const navigate = useNavigate();
  if (typeof window !== "undefined") {
    queueMicrotask(() => navigate({ to: "/app/dashboard" }));
  }
  return null;
}

function AppPasswordScreen() {
  const [pwd, setPwd] = useState("");
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-sidebar via-sidebar to-primary/30 p-4">
      <Card className="w-full max-w-md p-8 space-y-6 bg-card/95 backdrop-blur shadow-2xl">
        <div className="text-center space-y-2">
          <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-accent grid place-items-center text-primary-foreground text-3xl font-black shadow-lg">
            LX
          </div>
          <h1 className="text-3xl font-bold tracking-tight">LYNX</h1>
          <p className="text-sm text-muted-foreground">Point of Sale System</p>
        </div>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!actions.unlockApp(pwd)) toast.error("Wrong password");
          }}
        >
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              autoFocus
              type="password"
              placeholder="Enter app password"
              className="pl-9 h-12"
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full h-12 text-base font-semibold">
            Unlock
          </Button>
          <p className="text-xs text-center text-muted-foreground">Enter your device activation code (asked once)</p>
        </form>
      </Card>
    </div>
  );
}

function UserPickerScreen() {
  const users = useStore(s => s.users);
  const [selected, setSelected] = useState<string | null>(null);
  const [pwd, setPwd] = useState("");
  const user = users.find(u => u.id === selected);

  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-sidebar to-primary/20 p-4">
      <Card className="w-full max-w-2xl p-8 space-y-6 bg-card/95 backdrop-blur shadow-2xl">
        <div className="text-center">
          <h2 className="text-2xl font-bold">Select User</h2>
          <p className="text-sm text-muted-foreground">Choose your account to continue</p>
        </div>
        {!selected ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {users.map(u => (
              <button
                key={u.id}
                onClick={() => setSelected(u.id)}
                className="p-4 rounded-xl border-2 border-border hover:border-primary hover:bg-accent/10 transition-all text-left space-y-2"
              >
                <div className="size-10 rounded-lg bg-primary/10 grid place-items-center">
                  <UserIcon className="size-5 text-primary" />
                </div>
                <div className="font-semibold">{u.name}</div>
                <div className="text-xs text-muted-foreground">
                  {u.posType === "S" ? "Supermarket" : "Restaurant"}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!actions.loginUser(selected, pwd)) toast.error("Wrong password");
            }}
          >
            <div className="text-center">
              <div className="font-semibold text-lg">{user?.name}</div>
            </div>
            <Input
              autoFocus
              type="password"
              placeholder="User password"
              className="h-12"
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
            />
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => { setSelected(null); setPwd(""); }}>
                Back
              </Button>
              <Button type="submit" className="flex-1">Login</Button>
            </div>
          </form>
        )}
        <button
          onClick={() => actions.lockApp()}
          className="block mx-auto text-xs text-muted-foreground hover:text-foreground"
        >
          Lock app
        </button>
      </Card>
    </div>
  );
}
