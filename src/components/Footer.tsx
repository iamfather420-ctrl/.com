import { ArrowUpRight } from 'lucide-react';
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
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-5">
            <a
              href="#home"
              className="font-display text-xl font-bold tracking-[0.18em] text-white"
            >
              SOLVEX
            </a>
            <p className="mt-2 font-mono text-xs tracking-[0.14em] text-cyan-400">
              THE INFINITE SPACE SOLUTION ENGINE
            </p>
            <p className="mt-4 max-w-md text-sm leading-6 text-slate-400">
              Public business headquarters and commercial marketplace at{' '}
              <span className="font-mono text-slate-200">uarefake.com</span>. SOLVEX
              begins with the problem, develops the solution the problem demands, and
              builds purpose-built software to implement that solution.
            </p>
            <p className="mt-4 font-mono text-[11px] font-semibold tracking-[0.12em] text-cyan-300">
              DAISY AI OS — COMING SOON
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Built Upon The Infinite Space Solution Engine.
            </p>
          </div>

          {/* Navigation Columns */}
          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-white">
                Navigation
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a href="#home" className="text-slate-400 transition-colors hover:text-white">
                    Home
                  </a>
                </li>
                <li>
                  <a href="#singularity" className="text-slate-400 transition-colors hover:text-white">
                    Singularity Thesis
                  </a>
                </li>
                <li>
                  <a href="#about" className="text-slate-400 transition-colors hover:text-white">
                    About SOLVEX
                  </a>
                </li>
                <li>
                  <a href="#philosophy" className="text-slate-400 transition-colors hover:text-white">
                    Philosophy
                  </a>
                </li>
                <li>
                  <a href="#technology" className="text-slate-400 transition-colors hover:text-white">
                    The Technology
                  </a>
                </li>
                <li>
                  <a href="#capabilities" className="text-slate-400 transition-colors hover:text-white">
                    Capabilities
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-white">
                Commercial
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a href="#marketplace" className="text-slate-400 transition-colors hover:text-white">
                    Marketplace
                  </a>
                </li>
                <li>
                  <a href="#partners" className="text-slate-400 transition-colors hover:text-white">
                    Partner Portal
                  </a>
                </li>
                <li>
                  <a href="#procurement" className="text-slate-400 transition-colors hover:text-white">
                    Government Procurement
                  </a>
                </li>
                <li>
                  <a href="#nonprofits" className="text-slate-400 transition-colors hover:text-white">
                    SOLVEX for Nonprofits
                  </a>
                </li>
                <li>
                  <a href="#contact" className="text-slate-400 transition-colors hover:text-white">
                    Contact
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.hash = 'privacy';
                      onOpenLegal('privacy');
                    }}
                    className="text-left text-slate-400 transition-colors hover:text-white"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.hash = 'terms';
                      onOpenLegal('terms');
                    }}
                    className="text-left text-slate-400 transition-colors hover:text-white"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.hash = 'refund';
                      onOpenLegal('refund');
                    }}
                    className="text-left text-slate-400 transition-colors hover:text-white"
                  >
                    Refund Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.hash = 'license';
                      onOpenLegal('license');
                    }}
                    className="text-left text-slate-400 transition-colors hover:text-white"
                  >
                    License
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-white">
                Operational Environment
              </h3>
              <p className="mt-4 text-xs leading-5 text-slate-400">
                Protected operational execution, verification, and evidence live on a
                separate environment:
              </p>
              <a
                href="https://uarefake.space"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3.5 py-2 font-mono text-xs font-medium text-cyan-300 whitespace-nowrap transition-colors hover:border-cyan-400/50 hover:bg-white/10"
              >
                <span>uarefake.space</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SOLVEX. All rights reserved.</p>
          <p className="font-mono text-slate-500">
            uarefake.com · Public Headquarters & Marketplace
          </p>
        </div>
      </div>
    </footer>
  );
}
