import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, Info } from 'lucide-react';
import {
  NONPROFIT_PROOF_ACCEPT,
  NonprofitApplicationErrors,
  NonprofitApplicationFields,
  NonprofitApplicationReceipt,
  NonprofitEndpointAvailability,
  NonprofitStatusResult,
  fetchNonprofitApplicationStatus,
  isTerminalNonprofitStatus,
  loadNonprofitApplicationReceipt,
  nextNonprofitStatusPollDelayMs,
  probeNonprofitApplicationEndpoint,
  saveNonprofitApplicationReceipt,
  submitNonprofitApplication,
  validateNonprofitApplication,
} from '../data/nonprofitApplication';

const EMPTY_FIELDS: NonprofitApplicationFields = {
  organizationLegalName: '',
  country: '',
  registrationOrTaxExemptId: '',
  website: '',
  contactName: '',
  contactEmail: '',
  missionSummary: '',
  intendedUse: '',
  consentAccepted: false,
  proofDocument: null,
  websiteTrap: '',
};

interface NonprofitApplicationSectionProps {
  onOpenPrivacy: () => void;
}

export function NonprofitApplicationSection({
  onOpenPrivacy,
}: NonprofitApplicationSectionProps) {
  const [fields, setFields] = useState<NonprofitApplicationFields>(EMPTY_FIELDS);
  const [errors, setErrors] = useState<NonprofitApplicationErrors>({});
  const [availability, setAvailability] =
    useState<NonprofitEndpointAvailability>('checking');
  const [submitState, setSubmitState] = useState<
    'idle' | 'sending' | 'received' | 'not_open' | 'error'
  >('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [receipt, setReceipt] = useState<NonprofitApplicationReceipt | null>(null);
  const [liveStatus, setLiveStatus] = useState<NonprofitStatusResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    void probeNonprofitApplicationEndpoint().then((next) => {
      if (!cancelled) setAvailability(next);
    });
    const stored = loadNonprofitApplicationReceipt();
    if (stored) {
      setReceipt(stored);
      setApplicationId(stored.applicationId);
      setSubmitState('received');
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!receipt) return;
    let cancelled = false;
    let attempt = 0;
    let timer: number | null = null;

    const poll = async () => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        timer = window.setTimeout(() => {
          void poll();
        }, nextNonprofitStatusPollDelayMs(attempt));
        return;
      }
      const result = await fetchNonprofitApplicationStatus(receipt);
      if (cancelled) return;
      setLiveStatus(result);
      if (result.ok && isTerminalNonprofitStatus(result.status)) return;
      const delay = nextNonprofitStatusPollDelayMs(attempt);
      attempt += 1;
      timer = window.setTimeout(() => {
        void poll();
      }, delay);
    };

    void poll();
    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [receipt]);

  const updateField = <K extends keyof NonprofitApplicationFields>(
    key: K,
    value: NonprofitApplicationFields[K]
  ) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateNonprofitApplication(fields);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSubmitState('idle');
      return;
    }

    setSubmitState('sending');
    setStatusMessage('');
    setApplicationId('');
    const result = await submitNonprofitApplication(fields);
    if (result.status === 'received') {
      const nextReceipt = {
        applicationId: result.applicationId,
        statusToken: result.statusToken,
      };
      saveNonprofitApplicationReceipt(nextReceipt);
      setReceipt(nextReceipt);
      setSubmitState('received');
      setApplicationId(result.applicationId);
      setLiveStatus(null);
      setAvailability('open');
      return;
    }
    setSubmitState(result.status);
    setStatusMessage(result.message);
    if (result.status === 'not_open') setAvailability('not_open');
  };

  const inputClass =
    'mt-2 block min-h-[44px] w-full rounded-md border border-white/15 bg-[#06090F] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-cyan-400 focus:outline-none';

  return (
    <section
      id="nonprofits"
      aria-labelledby="nonprofits-heading"
      className="relative border-t border-white/10 bg-[#050608]/45 py-24 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          <div
            data-daisy-target="nonprofits-intro"
            className="rounded-xl border border-white/10 bg-[#06090F]/82 p-6 backdrop-blur-md sm:p-8 lg:col-span-5"
          >
            <p className="text-sm font-medium text-cyan-400">SOLVEX for Nonprofits</p>
            <h2
              id="nonprofits-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl"
            >
              Apply for reviewed nonprofit access.
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-200">
              Eligible nonprofit organizations may apply to use SOLVEX. Free use is
              granted only after review. Submitting this form does not approve the
              organization, start operational execution, or create a marketplace listing.
            </p>
            <div className="mt-8 space-y-4 rounded-xl border border-white/10 bg-[#0A0E15]/90 p-5">
              <div>
                <h3 className="text-sm font-semibold text-white">Review, not automatic approval</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Each application is reviewed against the submitted registration or
                  tax-exempt information. Approval is never automatic.
                </p>
              </div>
              <div className="border-t border-white/10 pt-4">
                <h3 className="text-sm font-semibold text-white">Privacy note</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Application details and any proof-of-status document are used only to
                  review nonprofit eligibility. See the{' '}
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="font-medium text-cyan-300 underline-offset-2 hover:underline"
                  >
                    privacy policy
                  </button>{' '}
                  for how public submissions are handled.
                </p>
              </div>
            </div>
          </div>

          <div
            id="nonprofit-application-panel"
            data-daisy-target="nonprofit-application"
            className="rounded-xl border border-white/12 bg-[#0A0E15]/88 p-6 backdrop-blur-md sm:p-8 lg:col-span-7"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
              <p className="text-sm font-semibold text-white">Nonprofit application form</p>
              <p className="font-mono text-xs text-slate-400">Review required · No automatic approval</p>
            </div>

            {availability === 'not_open' && (
              <div
                role="status"
                className="mb-5 rounded-lg border border-amber-500/35 bg-amber-950/25 p-4 text-sm text-amber-100"
              >
                Nonprofit application submissions open soon. You can complete the form,
                but it cannot be received until the application service is available.
              </div>
            )}
            {availability === 'unavailable' && (
              <div
                role="status"
                className="mb-5 rounded-lg border border-rose-500/35 bg-rose-950/20 p-4 text-sm text-rose-100"
              >
                The nonprofit application service is unavailable. Submissions are not
                being accepted right now.
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="nonprofit-website-trap">Leave this field blank</label>
                <input
                  id="nonprofit-website-trap"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={fields.websiteTrap}
                  onChange={(event) => updateField('websiteTrap', event.target.value)}
                />
              </div>

              <div>
                <label htmlFor="nonprofit-legal-name" className="block text-sm font-medium text-slate-200">
                  Organization legal name
                </label>
                <input
                  id="nonprofit-legal-name"
                  name="organizationLegalName"
                  type="text"
                  required
                  maxLength={200}
                  autoComplete="organization"
                  value={fields.organizationLegalName}
                  onChange={(event) => updateField('organizationLegalName', event.target.value)}
                  aria-invalid={Boolean(errors.organizationLegalName)}
                  aria-describedby={errors.organizationLegalName ? 'nonprofit-legal-name-error' : undefined}
                  className={inputClass}
                />
                {errors.organizationLegalName && (
                  <p id="nonprofit-legal-name-error" className="mt-1.5 text-xs text-rose-400">
                    {errors.organizationLegalName}
                  </p>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="nonprofit-country" className="block text-sm font-medium text-slate-200">
                    Country <span className="text-slate-400">(ISO code, such as US)</span>
                  </label>
                  <input
                    id="nonprofit-country"
                    name="country"
                    type="text"
                    required
                    maxLength={2}
                    autoComplete="country"
                    placeholder="US"
                    value={fields.country}
                    onChange={(event) => updateField('country', event.target.value)}
                    aria-invalid={Boolean(errors.country)}
                    aria-describedby={errors.country ? 'nonprofit-country-error' : undefined}
                    className={inputClass}
                  />
                  {errors.country && (
                    <p id="nonprofit-country-error" className="mt-1.5 text-xs text-rose-400">
                      {errors.country}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="nonprofit-registration-id" className="block text-sm font-medium text-slate-200">
                    Registration or tax-exempt ID
                  </label>
                  <input
                    id="nonprofit-registration-id"
                    name="registrationOrTaxExemptId"
                    type="text"
                    required
                    maxLength={80}
                    value={fields.registrationOrTaxExemptId}
                    onChange={(event) => updateField('registrationOrTaxExemptId', event.target.value)}
                    aria-invalid={Boolean(errors.registrationOrTaxExemptId)}
                    aria-describedby={
                      errors.registrationOrTaxExemptId
                        ? 'nonprofit-registration-id-error'
                        : 'nonprofit-registration-id-help'
                    }
                    placeholder="EIN, 501(c)(3), or local equivalent"
                    className={inputClass}
                  />
                  <p id="nonprofit-registration-id-help" className="mt-1.5 text-xs text-slate-400">
                    Examples include an EIN or 501(c)(3) identifier.
                  </p>
                  {errors.registrationOrTaxExemptId && (
                    <p id="nonprofit-registration-id-error" className="mt-1.5 text-xs text-rose-400">
                      {errors.registrationOrTaxExemptId}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="nonprofit-website" className="block text-sm font-medium text-slate-200">
                  Website <span className="text-slate-400">(optional, https://)</span>
                </label>
                <input
                  id="nonprofit-website"
                  name="website"
                  type="url"
                  maxLength={300}
                  autoComplete="url"
                  value={fields.website}
                  onChange={(event) => updateField('website', event.target.value)}
                  aria-invalid={Boolean(errors.website)}
                  aria-describedby={errors.website ? 'nonprofit-website-error' : undefined}
                  placeholder="https://example.org"
                  className={inputClass}
                />
                {errors.website && (
                  <p id="nonprofit-website-error" className="mt-1.5 text-xs text-rose-400">
                    {errors.website}
                  </p>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="nonprofit-contact-name" className="block text-sm font-medium text-slate-200">
                    Contact name
                  </label>
                  <input
                    id="nonprofit-contact-name"
                    name="contactName"
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    value={fields.contactName}
                    onChange={(event) => updateField('contactName', event.target.value)}
                    aria-invalid={Boolean(errors.contactName)}
                    aria-describedby={errors.contactName ? 'nonprofit-contact-name-error' : undefined}
                    className={inputClass}
                  />
                  {errors.contactName && (
                    <p id="nonprofit-contact-name-error" className="mt-1.5 text-xs text-rose-400">
                      {errors.contactName}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="nonprofit-contact-email" className="block text-sm font-medium text-slate-200">
                    Contact email
                  </label>
                  <input
                    id="nonprofit-contact-email"
                    name="contactEmail"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={fields.contactEmail}
                    onChange={(event) => updateField('contactEmail', event.target.value)}
                    aria-invalid={Boolean(errors.contactEmail)}
                    aria-describedby={errors.contactEmail ? 'nonprofit-contact-email-error' : undefined}
                    className={inputClass}
                  />
                  {errors.contactEmail && (
                    <p id="nonprofit-contact-email-error" className="mt-1.5 text-xs text-rose-400">
                      {errors.contactEmail}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="nonprofit-mission" className="block text-sm font-medium text-slate-200">
                  Mission summary
                </label>
                <textarea
                  id="nonprofit-mission"
                  name="missionSummary"
                  rows={4}
                  required
                  maxLength={4000}
                  value={fields.missionSummary}
                  onChange={(event) => updateField('missionSummary', event.target.value)}
                  aria-invalid={Boolean(errors.missionSummary)}
                  aria-describedby={errors.missionSummary ? 'nonprofit-mission-error' : undefined}
                  className="mt-2 block w-full rounded-md border border-white/15 bg-[#06090F] px-3.5 py-3 text-sm leading-6 text-white placeholder:text-slate-500 transition-colors focus:border-cyan-400 focus:outline-none"
                />
                {errors.missionSummary && (
                  <p id="nonprofit-mission-error" className="mt-1.5 text-xs text-rose-400">
                    {errors.missionSummary}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="nonprofit-intended-use" className="block text-sm font-medium text-slate-200">
                  Intended use of SOLVEX
                </label>
                <textarea
                  id="nonprofit-intended-use"
                  name="intendedUse"
                  rows={4}
                  required
                  maxLength={4000}
                  value={fields.intendedUse}
                  onChange={(event) => updateField('intendedUse', event.target.value)}
                  aria-invalid={Boolean(errors.intendedUse)}
                  aria-describedby={errors.intendedUse ? 'nonprofit-intended-use-error' : undefined}
                  className="mt-2 block w-full rounded-md border border-white/15 bg-[#06090F] px-3.5 py-3 text-sm leading-6 text-white placeholder:text-slate-500 transition-colors focus:border-cyan-400 focus:outline-none"
                />
                {errors.intendedUse && (
                  <p id="nonprofit-intended-use-error" className="mt-1.5 text-xs text-rose-400">
                    {errors.intendedUse}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="nonprofit-proof-document" className="block text-sm font-medium text-slate-200">
                  Proof-of-status document <span className="text-slate-400">(optional)</span>
                </label>
                <input
                  id="nonprofit-proof-document"
                  name="proofDocument"
                  type="file"
                  accept={NONPROFIT_PROOF_ACCEPT}
                  onChange={(event) =>
                    updateField('proofDocument', event.target.files?.[0] ?? null)
                  }
                  aria-invalid={Boolean(errors.proofDocument)}
                  aria-describedby={
                    errors.proofDocument
                      ? 'nonprofit-proof-document-error'
                      : 'nonprofit-proof-document-help'
                  }
                  className="mt-2 block w-full text-sm text-slate-300 file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
                />
                <p id="nonprofit-proof-document-help" className="mt-1.5 text-xs text-slate-400">
                  PDF, PNG, or JPEG, up to 512 KB.
                </p>
                {errors.proofDocument && (
                  <p id="nonprofit-proof-document-error" className="mt-1.5 text-xs text-rose-400">
                    {errors.proofDocument}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-white/10 bg-[#06090F] p-4">
                <label htmlFor="nonprofit-consent" className="flex items-start gap-3 text-sm leading-6 text-slate-200">
                  <input
                    id="nonprofit-consent"
                    name="consentAccepted"
                    type="checkbox"
                    checked={fields.consentAccepted}
                    onChange={(event) => updateField('consentAccepted', event.target.checked)}
                    aria-invalid={Boolean(errors.consentAccepted)}
                    aria-describedby={errors.consentAccepted ? 'nonprofit-consent-error' : undefined}
                    className="mt-1 h-4 w-4 rounded border-white/20 bg-[#0A0E15]"
                  />
                  <span>
                    I understand that free nonprofit use is granted only after review,
                    that submitting this form is not approval, and that the information
                    and optional proof-of-status document will be used to evaluate this
                    application.
                  </span>
                </label>
                {errors.consentAccepted && (
                  <p id="nonprofit-consent-error" className="mt-1.5 text-xs text-rose-400">
                    {errors.consentAccepted}
                  </p>
                )}
              </div>

              {submitState === 'received' && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-lg border border-cyan-500/35 bg-cyan-950/20 p-4 text-sm text-slate-200"
                >
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-white">
                      {liveStatus?.ok && liveStatus.status === 'APPROVED'
                        ? 'Application approved after review.'
                        : liveStatus?.ok && liveStatus.status === 'REJECTED'
                          ? 'Application was not approved.'
                          : 'Application received for review.'}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-300">
                      This receipt confirms intake only. Free use is granted only after
                      review and is not approved by this submission.
                    </p>
                    {applicationId ? (
                      <p className="mt-2 break-all font-mono text-xs text-cyan-300">
                        Receipt: {applicationId}
                      </p>
                    ) : null}
                    {liveStatus?.ok ? (
                      <p className="mt-2 text-xs leading-5 text-slate-200">
                        Current status: {liveStatus.status}
                        {liveStatus.status === 'REJECTED' && liveStatus.reviewReason
                          ? `. ${liveStatus.reviewReason}`
                          : '.'}{' '}
                        Approval is never automatic.
                      </p>
                    ) : null}
                    {liveStatus && !liveStatus.ok ? (
                      <p className="mt-2 text-xs leading-5 text-amber-200">{liveStatus.message}</p>
                    ) : null}
                    {receipt && !liveStatus ? (
                      <p className="mt-2 text-xs leading-5 text-slate-300">
                        Checking the live application status.
                      </p>
                    ) : null}
                  </div>
                </div>
              )}

              {(submitState === 'not_open' || submitState === 'error') && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-lg border border-rose-500/35 bg-rose-950/20 p-4 text-sm text-rose-100"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
                  <p>{statusMessage}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-xs text-slate-400">
                  Applications are sent to the SOLVEX nonprofit review service. No
                  third-party form provider is used.
                </p>
                <button
                  type="submit"
                  disabled={submitState === 'sending'}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-blue-500 disabled:cursor-wait disabled:opacity-60"
                >
                  {submitState === 'sending' ? 'Submitting application…' : 'Submit nonprofit application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
