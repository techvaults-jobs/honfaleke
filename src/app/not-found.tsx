import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6 text-center">
      <div>
        <p className="text-5xl font-bold text-brand-800">404</p>
        <p className="mt-2 text-muted-foreground">This page does not exist. Check the link, or start again below.</p>
        <Link href="/" className="mt-6 inline-block rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white">Go to the start</Link>
      </div>
    </main>
  );
}
