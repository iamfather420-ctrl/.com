import { useEffect } from 'react';
import { X } from 'lucide-react';

export type LegalDocumentId = 'privacy' | 'terms' | 'refund' | 'license';
export type LegalDocumentType = LegalDocumentId | null;

interface LegalModalProps {
  documentType: LegalDocumentType;
  onClose: () => void;
}

const TITLES: Record<LegalDocumentId, string> = {
  privacy: 'Privacy Policy — SOLVEX (uarefake.com)',
  terms: 'Terms of Service — SOLVEX (uarefake.com)',
  refund: 'Refund Policy — SOLVEX (uarefake.com)',
  license: 'License — SOLVEX (uarefake.com)',
};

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
            {TITLES[documentType]}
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

        <LegalDocument documentType={documentType} />
      </div>
    </div>
  );
}

export function LegalDocument({ documentType }: { documentType: LegalDocumentId }) {
  return (
        <div className="space-y-5 p-6 text-sm leading-6 text-slate-300">
          <p className="rounded-md border border-amber-400/40 bg-amber-950/30 px-3 py-2 text-xs font-semibold tracking-wide text-amber-200">
            Draft – pending owner approval. This text describes the current public site. It is not final legal advice.
          </p>
          {documentType === 'privacy' && <PrivacyDraft />}
          {documentType === 'terms' && <TermsDraft />}
          {documentType === 'refund' && <RefundDraft />}
          {documentType === 'license' && <LicenseDraft />}
        </div>
  );
}

function PrivacyDraft() {
  return (
    <>
      <p>
        This draft describes the public website at{' '}
        <span className="font-mono text-white">uarefake.com</span> and{' '}
        <span className="font-mono text-white">www.uarefake.com</span>.
      </p>
      <div>
        <h4 className="font-semibold text-white">1. What this site does</h4>
        <p className="mt-1.5">
          The site presents SOLVEX, shows the public marketplace catalog, accepts a
          SOLVEX for Nonprofits application, and offers a contact form. Operational
          sign-in and problem execution stay on{' '}
          <span className="font-mono text-cyan-300">uarefake.space</span>.
        </p>
      </div>
      <div>
        <h4 className="font-semibold text-white">2. Information sent from this site</h4>
        <p className="mt-1.5">
          The marketplace reads the published catalog from the SOLVEX backend. A
          nonprofit application is submitted to that backend for review. Daisy voice
          requests ask the backend to speak the walkthrough text. Camera and
          microphone access, when you turn those controls on, stay in the browser for
          presence and listening. This draft does not claim that every form on the
          page is stored by a separate email service.
        </p>
      </div>
      <div>
        <h4 className="font-semibold text-white">3. Payments</h4>
        <p className="mt-1.5">
          This website does not collect payment card details. Checkout stays closed
          while the backend reports that payments are not enabled.
        </p>
      </div>
    </>
  );
}

function TermsDraft() {
  return (
    <>
      <p>
        These draft terms cover use of the public SOLVEX website. They are not an
        offer to sell a product and they are not a grant of operational access.
      </p>
      <div>
        <h4 className="font-semibold text-white">1. Public information</h4>
        <p className="mt-1.5">
          Architecture figures on this site describe documented specifications. They
          are not a promise that every component runs on every request or that every
          submitted problem has been solved.
        </p>
      </div>
      <div>
        <h4 className="font-semibold text-white">2. Marketplace</h4>
        <p className="mt-1.5">
          The catalog shows only products the backend publishes as verified and
          priced. An empty catalog means no product is currently offered for sale.
          Purchasing opens only after the backend enables payments and a payment
          provider is chosen by the owner.
        </p>
      </div>
      <div>
        <h4 className="font-semibold text-white">3. Separate operational access</h4>
        <p className="mt-1.5">
          Using this public website does not authorize work on the protected SOLVEX
          terminal at <span className="font-mono text-cyan-300">uarefake.space</span>.
        </p>
      </div>
      <div>
        <h4 className="font-semibold text-white">4. Nonprofit applications</h4>
        <p className="mt-1.5">
          Submitting a nonprofit application asks SOLVEX to review the organization.
          Submission is not approval, and it is not a purchase.
        </p>
      </div>
    </>
  );
}

function RefundDraft() {
  return (
    <>
      <p>
        No purchase can be completed on this website today. The cart cannot take
        payment, and the backend currently reports that payments are not enabled.
      </p>
      <div>
        <h4 className="font-semibold text-white">1. No charge, no refund</h4>
        <p className="mt-1.5">
          Because this site does not collect payment, there is no charge to refund
          from a cart checkout on uarefake.com.
        </p>
      </div>
      <div>
        <h4 className="font-semibold text-white">2. Future purchases</h4>
        <p className="mt-1.5">
          Refund rules for a later paid purchase are not approved yet. Pricing,
          payment provider, and refund terms remain owner decisions. This draft does
          not set a refund window, a restocking rule, or an automatic refund.
        </p>
      </div>
    </>
  );
}

function LicenseDraft() {
  return (
    <>
      <p>
        This draft covers material shown on the public website. It does not license
        SOLVEX source code, models, or unpublished artifacts.
      </p>
      <div>
        <h4 className="font-semibold text-white">1. Site content</h4>
        <p className="mt-1.5">
          Text, images, and walkthrough material on uarefake.com are provided so
          visitors can read about SOLVEX. Copying that material for republication
          needs owner permission, except for ordinary viewing and linking.
        </p>
      </div>
      <div>
        <h4 className="font-semibold text-white">2. Marketplace products</h4>
        <p className="mt-1.5">
          A published product, if one later appears, is not licensed by viewing the
          catalog. Any product license would be issued only after a completed
          purchase and the owner-approved license terms. No such purchase is
          available on this site today.
        </p>
      </div>
      <div>
        <h4 className="font-semibold text-white">3. Daisy and the hologram</h4>
        <p className="mt-1.5">
          The Daisy walkthrough is part of this public site. It is not a grant to
          reuse the voice, avatar, or underlying SOLVEX systems.
        </p>
      </div>
    </>
  );
}
