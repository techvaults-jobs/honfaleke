import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { removeAdminUser } from "../../actions";
import { NewUserForm, ResetPasswordButton } from "./new-user-form";

export const metadata = { title: "Team" };

export default async function Team() {
  const me = await requireAdmin();
  const users = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, role: true } });
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Back-office team</h1>
        <p className="text-sm text-muted-foreground"><b>Admins</b> manage agents, messages and corrections. <b>Viewers</b> can only watch the figures.</p>
      </div>
      <Card>
        <CardHeader title={`People with access (${users.length})`} />
        <ul className="divide-y divide-border">
          {users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                  {u.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="font-medium">{u.name}{u.id === me.id && <span className="text-muted-foreground"> (you)</span>}</p>
                  <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                </div>
                <Badge tone={u.role === "ADMIN" ? "primary" : "neutral"}>{u.role === "ADMIN" ? "Admin" : "Viewer"}</Badge>
              </div>
              {me.role === "ADMIN" && u.id !== me.id && (
                <div className="flex items-center gap-3">
                  <ResetPasswordButton userId={u.id} />
                  <form action={removeAdminUser}>
                    <input type="hidden" name="userId" value={u.id} />
                    <button className="text-xs font-medium text-danger hover:underline">Remove</button>
                  </form>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
      {me.role === "ADMIN" && (
        <Card>
          <CardHeader title="Give someone access" description="They sign in at the monitoring address with this email and password." />
          <div className="p-5"><NewUserForm /></div>
        </Card>
      )}
    </div>
  );
}
