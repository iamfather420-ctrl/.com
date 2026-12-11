import { useEffect } from 'react';
import { X } from 'lucide-react';

export type LegalDocumentType = 'privacy' | 'terms' | null;

interface LegalModalProps {
  documentType: LegalDocumentType;
  onClose: () => void;
}

export function LegalModal({ documentType, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!documentType) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [documentType, onClose]);

  if (!documentType) return null;

  const isPrivacy = documentType === 'privacy';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-white/15 bg-[#0A0E15] text-slate-200"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between gap-4 border-b border-white/10 bg-[#0A0E15]/95 px-6 py-4 backdrop-blur">
          <h3 id="legal-modal-title" className="text-lg font-semibold text-white">
            {isPrivacy ? 'Privacy Policy — SOLVEX (uarefake.com)' : 'Terms of Service — SOLVEX (uarefake.com)'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal document"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6 text-sm leading-6 text-slate-300">
          {isPrivacy ? (
            <>
              <p>
                This public website (<span className="font-mono text-white">uarefake.com</span>)
                serves as the public business presentation and commercial marketplace
                headquarters for SOLVEX — The Infinite Space Solution Engine.
              </p>
              <div>
                <h4 className="font-semibold text-white">1. Data Collection Scope</h4>
                <p className="mt-1.5">
                  On this standalone public frontend, no contact inquiry data is stored
                  remotely or transmitted to an external email service until a secured
                  backend delivery integration is explicitly connected.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-white">2. Operational Environment Separation</h4>
                <p className="mt-1.5">
                  Operational authentication, problem execution, verification evidence,
                  and execution receipts are governed strictly within the separate
                  protected environment at{' '}
                  <span className="font-mono text-cyan-300">uarefake.space</span>. This
                  public site does not access or display operational terminal records.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-white">3. Marketplace Transactions</h4>
                <p className="mt-1.5">
                  No payment credentials are collected on this website while the
                  commercial catalog is preparing for release and payment processing
                  remains pending integration.
                </p>
              </div>
            </>
          ) : (
            <>
              <p>
                Access to and use of the SOLVEX public website at{' '}
                <span className="font-mono text-white">uarefake.com</span> is subject to
                the following operational and commercial boundaries.
              </p>
              <div>
                <h4 className="font-semibold text-white">1. Architectural Information</h4>
                <p className="mt-1.5">
                  Documented architectural figures (120 documented paradoxes, 88 DFRL
                  paradoxes, 32 DH paradoxes, and 54 canonical DN nodes) describe
                  documented specifications only. They do not represent a guarantee that
                  every component executes in every run or that every problem has been
                  solved.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-white">2. Marketplace Availability</h4>
                <p className="mt-1.5">
                  Only commercially approved SOLVEX products and services listed as
                  available may be purchased. Pricing and availability are subject to
                  authoritative server-side verification once payment processing is
                  enabled.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-white">3. Separate Operational Access</h4>
                <p className="mt-1.5">
                  Use of this public business website does not confer authority,
                  authorization, or operational access to the protected SOLVEX terminal
                  at <span className="font-mono text-cyan-300">uarefake.space</span>.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
