import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { PasswordForm } from "./password-form";

export const metadata = { title: "My account" };

export default async function Account() {
  const me = await requireAdmin();
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">My account</h1>
        <p className="text-sm text-muted-foreground">Your sign-in details for the back office.</p>
      </div>
      <Card>
        <CardHeader title="Profile" />
        <dl className="grid gap-4 p-5 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Name</dt><dd className="mt-0.5 font-medium">{me.name}</dd></div>
          <div><dt className="text-muted-foreground">Email</dt><dd className="mt-0.5 font-medium break-all">{me.email}</dd></div>
          <div><dt className="text-muted-foreground">Access</dt><dd className="mt-1"><Badge tone={me.role === "ADMIN" ? "primary" : "neutral"}>{me.role === "ADMIN" ? "Admin" : "Viewer"}</Badge></dd></div>
        </dl>
      </Card>
      <Card>
        <CardHeader title="Change password" description="At least 10 characters. Changing it signs you out on every other device." />
        <div className="p-5"><PasswordForm /></div>
      </Card>
    </div>
  );
}
