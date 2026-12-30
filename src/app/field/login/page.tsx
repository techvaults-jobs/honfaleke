import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { InstallApp } from "@/components/install-app";
import { currentAgent } from "@/lib/auth";
import { getBase } from "@/lib/hosts";
import standing from "../../../../public/images/faleke-chamber.webp";
import { LoginForm } from "./login-form";

export const metadata = { title: "Agent sign in" };

export default async function AgentLogin() {
  const base = await getBase("field");
  if (await currentAgent()) redirect(base || "/");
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
      <LoginForm />
      <InstallApp variant="button" className="mt-4 w-full" />
    </AuthShell>
  );
}
