import Link from 'next/link';
import { ArrowRight, Building2, CirclePlay, Store } from 'lucide-react';
import { buyerSignup, guidedDemo, interactiveDemo, portalLogin, supplierSignup } from '@/lib/portal-links';

const paths = [
  { ...buyerSignup, icon: Building2 },
  { ...supplierSignup, icon: Store },
];

export function PortalActions() {
  return (
    <nav aria-label="ProcureChain portal" className="min-w-0 rounded-2xl border border-white/20 bg-[#0b172b]/95 p-2 text-white shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-x-3 px-3">
        <h2 className="py-2 text-sm font-semibold">ProcureChain portal</h2>
        <a href={portalLogin.href} className="inline-flex min-h-11 items-center gap-1 rounded text-sm font-medium text-blue-300 hover:underline">
          {portalLogin.label}<ArrowRight size={15} aria-hidden="true" className="rtl:rotate-180" />
        </a>
      </div>
      {paths.map(({ href, label, description, icon: Icon }) => (
        <a key={href} href={href} className="group flex min-w-0 items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-white/10 focus-visible:bg-white/10">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-400/15 text-blue-300">
            <Icon size={20} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{label}</span>
            <span className="mt-0.5 block text-xs leading-5 text-slate-300">{description}</span>
          </span>
          <ArrowRight size={17} aria-hidden="true" className="shrink-0 text-blue-300 group-hover:text-white rtl:rotate-180" />
        </a>
      ))}
    </nav>
  );
}

export function DemoActions() {
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-3">
        <a href={interactiveDemo.href} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <CirclePlay size={18} aria-hidden="true" />{interactiveDemo.label}
        </a>
        <Link href={guidedDemo.href} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/40 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">
          {guidedDemo.label}
        </Link>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-300">{interactiveDemo.description}</p>
    </div>
  );
}
