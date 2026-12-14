import { FormEvent, useState } from 'react';
import { Info, AlertCircle, ArrowRight, ArrowUpRight } from 'lucide-react';

const INQUIRY_TYPES = [
  'General business inquiry',
  'Partnership inquiry',
  'Commercial inquiry',
  'Marketplace inquiry',
] as const;

type InquiryType = (typeof INQUIRY_TYPES)[number];

interface FormErrors {
  name?: string;
  email?: string;
  inquiryType?: string;
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ContactSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [inquiryType, setInquiryType] = useState<InquiryType>(
    'General business inquiry'
  );
  const [message, setMessage] = useState('');
  // Hidden honeypot field for automated bot filtering
  const [companyWebsiteTrap, setCompanyWebsiteTrap] = useState('');

  const [errors, setErrors] = useState<FormErrors>({});
  const [inquiryId, setInquiryId] = useState('');
  const [validationState, setValidationState] = useState<
    'idle' | 'sending' | 'sent' | 'failed' | 'blocked'
  >('idle');

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = 'Please enter your name (at least 2 characters).';
    } else if (trimmedName.length > 120) {
      nextErrors.name = 'Name must be 120 characters or fewer.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter a valid business email address.';
    } else if (trimmedEmail.length > 254 || !EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a properly formatted email address.';
    }

    if (!INQUIRY_TYPES.includes(inquiryType)) {
      nextErrors.inquiryType = 'Please select a valid inquiry type.';
    }

    if (trimmedMessage.length < 15) {
      nextErrors.message =
        'Please provide at least 15 characters describing your inquiry.';
    } else if (trimmedMessage.length > 3000) {
      nextErrors.message = 'Message must be 3,000 characters or fewer.';
    }

    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (companyWebsiteTrap.trim().length > 0) {
      setValidationState('blocked');
      return;
    }

    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setValidationState('idle');
      return;
    }

    setValidationState('sending');
    setInquiryId('');
    try {
      const response = await fetch('https://solvex-kinetic-120-clone.onrender.com/public/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), inquiryType, message: message.trim(), website: companyWebsiteTrap }),
        cache: 'no-store',
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.accepted !== true) {
        throw new Error(payload?.state === 'RATE_LIMITED' ? 'Please wait a minute before sending another inquiry.' : 'The inquiry could not be delivered. Please try again shortly.');
      }
      setInquiryId(typeof payload.inquiryId === 'string' ? payload.inquiryId : '');
      setValidationState('sent');
    } catch (error) {
      console.error('[PUBLIC-INQUIRY] submission failed', error);
      setValidationState('failed');
    }
  };

  const handleSelectInquiryPath = (type: InquiryType) => {
    setInquiryType(type);
    const formPanel = document.getElementById('contact-form-panel');
    if (formPanel) {
      formPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      const nameInput = document.getElementById('contact-name') as HTMLInputElement | null;
      nameInput?.focus({ preventScroll: true });
    }, 450);
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative border-t border-white/10 bg-[#050608]/45 py-24 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Visitor Access Pathways: Guest Profile, Business Inquiry & Partnership */}
        <div
          id="access-pathways"
          data-daisy-target="access-pathways"
          className="mb-14 rounded-xl border border-white/12 bg-[#06090F]/85 p-6 backdrop-blur-md sm:p-8"
        >
          <div className="flex flex-col gap-3 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-cyan-400">
                Direct Access Pathways
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Find the path that applies to you.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-300">
              Explore SOLVEX and experience RAN as a guest, bring forward a direct
              business inquiry, or connect with us regarding a partnership.
            </p>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {/* Path 1: Guest Profile Access */}
            <div
              data-daisy-target="guest-profile-access"
              className="flex flex-col justify-between rounded-xl border border-cyan-500/35 bg-[#0A101A]/92 p-6 transition-colors duration-150 hover:border-cyan-400/60"
            >
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.14em] text-cyan-400">
                  01 · EXPLORE &amp; EXPERIENCE RAN
                </p>
                <h3 className="mt-3 text-xl font-semibold tracking-tight text-white">
                  Guest Profile
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-slate-300">
                  Enter the guest environment to explore SOLVEX, experience RAN, and
                  access the available testing experience before deciding whether to
                  take things further.
                </p>
              </div>
              <div className="mt-6 border-t border-white/10 pt-5">
                <a
                  id="guest-profile-button"
                  data-daisy-target="guest-profile-button"
                  href="https://uarefake.space/workspace?tab=intake&source=uarefake.com&entry=guest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-cyan-400/55 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition-colors duration-150 hover:border-cyan-300 hover:bg-cyan-500/25"
                >
                  <span>Guest Profile</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <p className="mt-2.5 text-center font-mono text-[11px] text-slate-400">
                  No account registration required
                </p>
              </div>
            </div>

            {/* Path 2: Business Inquiry Access */}
            <div
              data-daisy-target="business-inquiry-access"
              className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#0A0E15]/92 p-6 transition-colors duration-150 hover:border-blue-400/50"
            >
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.14em] text-blue-400">
                  02 · BUSINESS SOLUTIONS
                </p>
                <h3 className="mt-3 text-xl font-semibold tracking-tight text-white">
                  Business Inquiry
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-slate-300">
                  Bring forward the specific challenges your organization is facing
                  and explore how SOLVEX can develop solutions around your actual
                  business requirements.
                </p>
              </div>
              <div className="mt-6 border-t border-white/10 pt-5">
                <button
                  id="business-inquiry-button"
                  data-daisy-target="business-inquiry-button"
                  type="button"
                  onClick={() => handleSelectInquiryPath('General business inquiry')}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-500"
                >
                  <span>Business Inquiry</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <p className="mt-2.5 text-center font-mono text-[11px] text-slate-400">
                  Direct public business intake
                </p>
              </div>
            </div>

            {/* Path 3: Partnership Information & Access */}
            <div
              data-daisy-target="partnership-access"
              className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#0A0E15]/92 p-6 transition-colors duration-150 hover:border-indigo-400/50"
            >
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.14em] text-indigo-300">
                  03 · COLLABORATION
                </p>
                <h3 className="mt-3 text-xl font-semibold tracking-tight text-white">
                  Partnership Access
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-slate-300">
                  Interested in working with us, developing a partnership, or
                  exploring what collaboration could look like? Access our partnership
                  intake directly here.
                </p>
              </div>
              <div className="mt-6 border-t border-white/10 pt-5">
                <button
                  id="partnership-button"
                  data-daisy-target="partnership-button"
                  type="button"
                  onClick={() => handleSelectInquiryPath('Partnership inquiry')}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:border-indigo-400/60 hover:bg-white/10"
                >
                  <span>Partnership Inquiry</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <p className="mt-2.5 text-center font-mono text-[11px] text-slate-400">
                  Strategic partnership &amp; collaboration
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Public Contact Scope & Domain Separation */}
          <div className="rounded-xl border border-white/10 bg-[#06090F]/82 p-6 backdrop-blur-md sm:p-8 lg:col-span-5">
            <p className="text-sm font-medium text-cyan-400">Public Contact</p>
            <h2
              id="contact-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl"
            >
              Commercial & business inquiries.
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-200">
              Use this public inquiry form for general business communication,
              commercial questions, partnership discussions, or SOLVEX marketplace
              inquiries.
            </p>

            <div className="mt-8 space-y-4 rounded-xl border border-white/10 bg-[#0A0E15]/90 p-5">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Environment Boundary
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  This contact channel serves public business communication on{' '}
                  <span className="font-mono text-slate-100">uarefake.com</span> only. It
                  is completely separate from the protected operational terminal at{' '}
                  <span className="font-mono text-cyan-300">uarefake.space</span> and
                  does not accept operational problem execution requests.
                </p>
              </div>

              <div className="border-t border-white/10 pt-4">
                <h3 className="text-sm font-semibold text-white">
                  Public Inquiry Intake
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Submissions are securely stored for business review through the SOLVEX
                  intake service. This channel is separate from operational problem execution.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Validated Business Inquiry Form */}
          <div
            id="contact-form-panel"
            data-daisy-target="contact-form"
            className="rounded-xl border border-white/12 bg-[#0A0E15]/88 p-6 backdrop-blur-md sm:p-8 lg:col-span-7"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
              <p className="text-sm font-semibold text-white">
                Public Business Inquiry Form
              </p>
              <p className="font-mono text-xs text-slate-400">
                Secure public intake · Business review
              </p>
            </div>
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Honeypot anti-spam field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="contact-website-trap">Leave this field blank</label>
                <input
                  id="contact-website-trap"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={companyWebsiteTrap}
                  onChange={(event) => setCompanyWebsiteTrap(event.target.value)}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    placeholder="Your full name"
                    className="mt-2 block min-h-[44px] w-full rounded-md border border-white/15 bg-[#06090F] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-cyan-400 focus:outline-none"
                  />
                  {errors.name && (
                    <p
                      id="contact-name-error"
                      className="mt-1.5 text-xs text-rose-400"
                    >
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Email
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    placeholder="name@company.com"
                    className="mt-2 block min-h-[44px] w-full rounded-md border border-white/15 bg-[#06090F] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-cyan-400 focus:outline-none"
                  />
                  {errors.email && (
                    <p
                      id="contact-email-error"
                      className="mt-1.5 text-xs text-rose-400"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-inquiry-type"
                  className="block text-sm font-medium text-slate-200"
                >
                  Inquiry Type
                </label>
                <select
                  id="contact-inquiry-type"
                  name="inquiryType"
                  value={inquiryType}
                  onChange={(event) =>
                    setInquiryType(event.target.value as InquiryType)
                  }
                  className="mt-2 block min-h-[44px] w-full rounded-md border border-white/15 bg-[#06090F] px-3.5 py-2.5 text-sm text-white transition-colors focus:border-cyan-400 focus:outline-none"
                >
                  {INQUIRY_TYPES.map((type) => (
                    <option key={type} value={type} className="bg-[#0A0E15] text-white">
                      {type}
                    </option>
                  ))}
                </select>
                {errors.inquiryType && (
                  <p className="mt-1.5 text-xs text-rose-400">{errors.inquiryType}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Message
                  </label>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {message.length} / 3000
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  required
                  maxLength={3000}
                  value={message}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    if (errors.message) {
                      setErrors((prev) => ({ ...prev, message: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={
                    errors.message ? 'contact-message-error' : undefined
                  }
                  placeholder="Describe your business, partnership, commercial, or marketplace inquiry."
                  className="mt-2 block w-full rounded-md border border-white/15 bg-[#06090F] px-3.5 py-3 text-sm leading-6 text-white placeholder:text-slate-500 transition-colors focus:border-cyan-400 focus:outline-none"
                />
                {errors.message && (
                  <p
                    id="contact-message-error"
                    className="mt-1.5 text-xs text-rose-400"
                  >
                    {errors.message}
                  </p>
                )}
              </div>

              {/* Honest Validation Feedback (Never Claims Delivery or Receipt) */}
              {validationState === 'sent' && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-lg border border-cyan-500/35 bg-cyan-950/20 p-4 text-sm text-slate-200"
                >
                  <Info
                    className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-white">
                      Business inquiry received.
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-300">
                      Your inquiry has been stored for business review. This receipt confirms
                      intake only; it does not start operational execution or authorize a purchase.
                    </p>
                  </div>
                  {inquiryId && <p className="mt-2 break-all font-mono text-xs text-cyan-300">Receipt: {inquiryId}</p>}
                </div>
              )}

              {validationState === 'failed' && (
                <div role="alert" className="rounded-lg border border-rose-500/35 bg-rose-950/20 p-4 text-sm text-rose-200">
                  Inquiry delivery is temporarily unavailable. Your message was not confirmed as received. Please try again.
                </div>
              )}

              {validationState === 'blocked' && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-lg border border-amber-500/35 bg-amber-950/25 p-4 text-sm text-amber-200"
                >
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                  <p>Submission could not be processed. Please review your entry.</p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-400">
                  Your inquiry is routed to the SOLVEX business intake service.
                </p>
                <button
                  type="submit"
                  disabled={validationState === 'sending'}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-blue-500 disabled:cursor-wait disabled:opacity-60"
                >
                  {validationState === 'sending' ? 'Sending Inquiry…' : 'Send Business Inquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
