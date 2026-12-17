import { LegalDocumentType } from './LegalModal';

interface FooterProps {
  onOpenLegal: (docType: Exclude<LegalDocumentType, null>) => void;
}

export function Footer({ onOpenLegal }: FooterProps) {
  return (
    <footer
      data-daisy-target="site-footer"
      className="border-t border-white/10 bg-[#040507] text-slate-300"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
        <div className="max-w-xl">
          <a
            href="#home"
            className="font-display text-xl font-bold tracking-[0.18em] text-white"
          >
            SOLVEX
          </a>
          <p className="mt-2 font-mono text-xs tracking-[0.14em] text-cyan-400">
            THE INFINITE SPACE SOLUTION ENGINE
          </p>
          <p className="mt-4 text-sm leading-6 text-slate-400">
            uarefake.com is the public introduction. The operational experience,
            business inquiries, problem submissions, guest portal, and proof terminal
            belong in the separate SOLVEX environment at uarefake.space.
          </p>
          <p className="mt-4 font-mono text-[11px] font-semibold tracking-[0.12em] text-cyan-300">DAISY AI OS — COMING SOON</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">Built Upon The Infinite Space Solution Engine.</p>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-3 text-xs text-slate-500">
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="transition-colors hover:text-white"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="transition-colors hover:text-white"
          >
            Terms of Service
          </button>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-slate-600">
        © {new Date().getFullYear()} SOLVEX. All rights reserved. · uarefake.com · Public Introduction
      </div>
    </footer>
  );
}
