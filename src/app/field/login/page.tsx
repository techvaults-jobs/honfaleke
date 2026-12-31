import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { InstallApp } from "@/components/install-app";
import { Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { currentAgent } from "@/lib/auth";
import { fieldIsOpen, readFieldAccess } from "@/lib/security";
import { getBase } from "@/lib/hosts";
import standing from "../../../../public/images/faleke-chamber.webp";
import { LoginForm } from "./login-form";

export const metadata = { title: "Agent sign in" };

export default async function AgentLogin() {
  const base = await getBase("field");
  if (await currentAgent()) redirect(base || "/");
  const open = await fieldIsOpen();
  const access = open ? null : await readFieldAccess();
  return (
    <AuthShell
      photo={standing}
      photoAlt="Hon. Abiodun James Faleke"
      eyebrow="Polling unit agents"
      title={<>Election day <span className="text-gold-500">report</span></>}
      lead="Sign in with the phone number and 6-digit PIN your coordinator sent you."
      homeHref="/"
      brandSub="Field reporting"
      footer={<>No PIN yet, or forgot it? Call your ward coordinator. Agent accounts are created by the campaign office.</>}
    >
      {open ? (
        <>
          <LoginForm />
          <InstallApp variant="button" className="mt-4 w-full" />
        </>
      ) : (
        <Card className="p-6 text-center sm:p-7">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary text-gold-500"><Lock className="size-5" /></span>
          <h2 className="mt-4 text-xl font-bold text-brand-900">Agent reporting is closed</h2>
          <p className="mt-2 text-muted-foreground">{access?.message || "The situation room has closed the agent app. Thank you for your service."}</p>
        </Card>
      )}
    </AuthShell>
  );
}
