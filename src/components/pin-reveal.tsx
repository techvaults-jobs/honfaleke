"use client";

/** Shows a new PIN once, with a WhatsApp message the admin can send. */
export function PinReveal({ name, phone, pin, fieldUrl }: { name?: string; phone: string; pin: string; fieldUrl: string }) {
  const text = [
    `Hello${name ? " " + name : ""}, you are a Faleke 2027 polling unit agent.`,
    "",
    "To sign in:",
    `1. Open this link: ${fieldUrl}`,
    `2. Phone number: ${phone}`,
    `3. PIN: ${pin}`,
    "",
    "Then tap Install so the app stays on your phone.",
    "Keep your PIN secret. Do not share it with anyone.",
  ].join("\n");
  const wa = `https://wa.me/234${phone.slice(1)}?text=${encodeURIComponent(text)}`;
  return (
    <div className="rounded-xl border-2 border-gold-500 bg-gold-100 p-4">
      <p className="text-sm font-semibold text-brand-900">PIN for {phone} — shown only now</p>
      <p className="my-1 font-mono text-4xl font-black tracking-[.3em] text-brand-950">{pin}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <a href={wa} target="_blank" rel="noreferrer" className="btn-primary px-3 py-2 text-sm">Send on WhatsApp</a>
        <button type="button" onClick={() => navigator.clipboard?.writeText(text)} className="btn-ghost px-3 py-2 text-sm">Copy message</button>
      </div>
    </div>
  );
}
