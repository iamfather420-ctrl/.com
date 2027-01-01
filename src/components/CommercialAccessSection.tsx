import { FormEvent, useState } from 'react';
import { ArrowRight, Building2, FileText, Handshake, Landmark, ShieldCheck } from 'lucide-react';

type IntakeKind = 'partner' | 'government';
type SubmissionState = 'idle' | 'sending' | 'sent' | 'failed';

interface IntakeFormProps { kind: IntakeKind; }

const API_URL = 'https://solvex-kinetic-120-clone.onrender.com/public/inquiries';

function IntakeForm({ kind }: IntakeFormProps) {
  const isPartner = kind === 'partner';
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [website, setWebsite] = useState('');
  const [solicitation, setSolicitation] = useState('');
  const [product, setProduct] = useState('');
  const [deadline, setDeadline] = useState('');
  const [procurementMethod, setProcurementMethod] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState<SubmissionState>('idle');
  const [receipt, setReceipt] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (honeypot.trim()) return;
    setState('sending');
    setReceipt('');
    const details = isPartner
      ? [
          'PARTNER DISTRIBUTION INQUIRY',
          'Organization: ' + organization.trim(),
          'Role: ' + role.trim(),
          'Website: ' + (website.trim() || 'Not provided'),
          'Details: ' + message.trim(),
        ].join('\n')
      : [
          'GOVERNMENT PROCUREMENT INQUIRY',
          'Agency / department: ' + organization.trim(),
          'Solicitation / RFP: ' + (solicitation.trim() || 'Not provided'),
          'Solution of interest: ' + product.trim(),
          'Procurement method: ' + (procurementMethod.trim() || 'Not provided'),
          'Response deadline: ' + (deadline.trim() || 'Not provided'),
          'Requirements / details: ' + message.trim(),
        ].join('\n');

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          inquiryType: isPartner ? 'Partnership inquiry' : 'Government procurement inquiry',
          message: details,
          website: honeypot,
        }),
        cache: 'no-store',
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.accepted !== true) throw new Error(payload?.state || 'INQUIRY_NOT_ACCEPTED');
      setReceipt(typeof payload.inquiryId === 'string' ? payload.inquiryId : '');
      setState('sent');
    } catch (error) {
      console.error('[' + kind.toUpperCase() + '-INTAKE] submission failed', error);
      setState('failed');
    }
  };

  const fieldClass = 'mt-2 block min-h-[44px] w-full rounded-md border border-white/15 bg-[#06090F] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none';
  const labelClass = 'block text-sm font-medium text-slate-200';

  return (
    <form onSubmit={handleSubmit} className="mt-7 space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor={kind + '-name'}>Contact name</label>
          <input id={kind + '-name'} className={fieldClass} required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Your name" />
        </div>
        <div>
          <label className={labelClass} htmlFor={kind + '-email'}>Business email</label>
          <input id={kind + '-email'} className={fieldClass} type="email" required maxLength={254} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@organization.com" />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor={kind + '-organization'}>{isPartner ? 'Company / organization' : 'Government agency / department'}</label>
          <input id={kind + '-organization'} className={fieldClass} required maxLength={180} value={organization} onChange={event => setOrganization(event.target.value)} placeholder={isPartner ? 'Organization name' : 'Agency and department'} />
        </div>
        {isPartner ? (
          <>
            <div>
              <label className={labelClass} htmlFor="partner-role">Your role</label>
              <input id="partner-role" className={fieldClass} required maxLength={120} value={role} onChange={event => setRole(event.target.value)} placeholder="e.g. Partnerships Director" />
            </div>
            <div>
              <label className={labelClass} htmlFor="partner-website">Company website (optional)</label>
              <input id="partner-website" className={fieldClass} type="url" maxLength={300} value={website} onChange={event => setWebsite(event.target.value)} placeholder="https://example.com" />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className={labelClass} htmlFor="government-solicitation">Solicitation / RFP number (optional)</label>
              <input id="government-solicitation" className={fieldClass} maxLength={160} value={solicitation} onChange={event => setSolicitation(event.target.value)} placeholder="Solicitation reference" />
            </div>
            <div>
              <label className={labelClass} htmlFor="government-product">Solution or product of interest</label>
              <input id="government-product" className={fieldClass} required maxLength={180} value={product} onChange={event => setProduct(event.target.value)} placeholder="Marketplace solution or requirement" />
            </div>
            <div>
              <label className={labelClass} htmlFor="government-method">Procurement method (optional)</label>
              <select id="government-method" className={fieldClass} value={procurementMethod} onChange={event => setProcurementMethod(event.target.value)}>
                <option value="">Select if known</option>
                <option>RFP / competitive solicitation</option>
                <option>RFQ / quotation</option>
                <option>Direct purchase</option>
                <option>Cooperative purchasing</option>
                <option>Prime contractor / subcontract</option>
                <option>Other / not yet determined</option>
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor="government-deadline">Response deadline (optional)</label>
              <input id="government-deadline" className={fieldClass} type="date" value={deadline} onChange={event => setDeadline(event.target.value)} />
            </div>
          </>
        )}
      </div>
      <div>
        <label className={labelClass} htmlFor={kind + '-message'}>{isPartner ? 'How would you like to work together?' : 'Procurement requirements / additional details'}</label>
        <textarea id={kind + '-message'} className={fieldClass + ' min-h-32'} rows={4} required minLength={15} maxLength={1800} value={message} onChange={event => setMessage(event.target.value)} placeholder={isPartner ? 'A short introduction to your customer base, distribution reach, or integration practice is enough to start.' : 'Include required documentation, security requirements, contract terms, or relevant procurement context.'} />
      </div>
      <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor={kind + '-website-trap'}>Leave this field empty</label>
        <input id={kind + '-website-trap'} tabIndex={-1} autoComplete="off" value={honeypot} onChange={event => setHoneypot(event.target.value)} />
      </div>
      {state === 'sent' && (
        <div role="status" className="rounded-lg border border-cyan-500/35 bg-cyan-950/20 p-4 text-sm text-slate-200">
          <p className="font-semibold text-white">Inquiry accepted for review.</p>
          <p className="mt-1 text-xs leading-5 text-slate-300">This confirms intake only. It does not grant partner access, create a contract, establish procurement eligibility, or authorize a purchase.</p>
          {receipt && <p className="mt-2 break-all font-mono text-xs text-cyan-300">Receipt: {receipt}</p>}
        </div>
      )}
      {state === 'failed' && <p role="alert" className="rounded-lg border border-rose-500/35 bg-rose-950/20 p-4 text-sm text-rose-200">The inquiry was not confirmed as received. Please try again shortly.</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-md text-xs leading-5 text-slate-400">No fee or lengthy application is required to start a conversation. Further documentation is requested only when relevant.</p>
        <button type="submit" disabled={state === 'sending'} className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-wait disabled:opacity-60">
          {state === 'sending' ? 'Submitting…' : isPartner ? 'Start a Partner Conversation' : 'Submit Procurement Inquiry'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

export function CommercialAccessSection() {
  return (
    <>
      <section id="partners" aria-labelledby="partners-heading" className="relative scroll-mt-20 border-t border-white/10 bg-[#050608]/45 py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs tracking-[0.2em] text-cyan-400">SOLVEX PARTNER NETWORK</p>
              <h2 id="partners-heading" className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Partner Portal</h2>
              <p className="mt-5 text-base leading-7 text-slate-300">A direct route for software distributors, resellers, systems integrators, and technology delivery partners to discuss bringing verified SOLVEX-generated solutions to their existing customers.</p>
              <div className="mt-8 space-y-5">
                <div className="flex gap-3"><Handshake className="mt-1 h-5 w-5 shrink-0 text-cyan-300" /><div><h3 className="font-semibold text-white">Distribution and referral</h3><p className="mt-1 text-sm leading-6 text-slate-400">Introduce customer needs, distribute approved solution bundles, and track opportunities under a written agreement.</p></div></div>
                <div className="flex gap-3"><FileText className="mt-1 h-5 w-5 shrink-0 text-cyan-300" /><div><h3 className="font-semibold text-white">Verified product materials</h3><p className="mt-1 text-sm leading-6 text-slate-400">Access approved product descriptions, verification records, software bills of materials, and relevant technical evidence when authorized.</p></div></div>
                <div className="flex gap-3"><ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-cyan-300" /><div><h3 className="font-semibold text-white">Permission-separated access</h3><p className="mt-1 text-sm leading-6 text-slate-400">Partner access is limited to explicitly authorized commercial functions. It never grants authority over SOLVEX execution, verification gates, or customer data outside the partner's scope.</p></div></div>
              </div>
              <div className="mt-8 rounded-lg border border-white/10 bg-[#080C13]/80 p-4 text-sm leading-6 text-slate-300">
                <p className="font-semibold text-white">How onboarding works</p>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-400">
                  <li>Send a short introduction—no paid registration or lengthy application.</li>
                  <li>SOLVEX reviews fit and discusses a suitable distribution model.</li>
                  <li>Any agreement, commercial permissions, and account access are separately approved.</li>
                </ol>
              </div>
            </div>
            <div className="rounded-xl border border-cyan-500/25 bg-[#070B12]/90 p-6 backdrop-blur-md sm:p-8 lg:col-span-7">
              <div className="flex items-center gap-3"><Building2 className="h-6 w-6 text-cyan-300" /><div><p className="font-mono text-xs tracking-wider text-cyan-400">PARTNER INTAKE</p><h3 className="mt-1 text-xl font-semibold text-white">Start with a conversation</h3></div></div>
              <IntakeForm kind="partner" />
            </div>
          </div>
        </div>
      </section>
      <section id="procurement" aria-labelledby="procurement-heading" className="relative scroll-mt-20 border-t border-white/10 bg-[#080B11]/70 py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs tracking-[0.2em] text-cyan-400">PUBLIC-SECTOR BUYERS</p>
              <h2 id="procurement-heading" className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Government Procurement</h2>
              <p className="mt-5 text-base leading-7 text-slate-300">A dedicated intake path for government agencies, public institutions, and authorized contracting partners evaluating a SOLVEX-generated software solution.</p>
              <div className="mt-8 space-y-5">
                <div className="flex gap-3"><Landmark className="mt-1 h-5 w-5 shrink-0 text-cyan-300" /><div><h3 className="font-semibold text-white">Agency and solicitation details</h3><p className="mt-1 text-sm leading-6 text-slate-400">Identify the agency, department, procurement method, solicitation number, and applicable deadline.</p></div></div>
                <div className="flex gap-3"><FileText className="mt-1 h-5 w-5 shrink-0 text-cyan-300" /><div><h3 className="font-semibold text-white">Documentation requirements</h3><p className="mt-1 text-sm leading-6 text-slate-400">Describe security, accessibility, insurance, contract, and other required documentation. Do not submit classified or controlled information through this public form.</p></div></div>
                <div className="flex gap-3"><ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-cyan-300" /><div><h3 className="font-semibold text-white">Procurement status remains explicit</h3><p className="mt-1 text-sm leading-6 text-slate-400">An inquiry is not a bid, certification, representation of eligibility, or contract award. Claims and supporting evidence are reviewed separately.</p></div></div>
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#05080E]/90 p-6 backdrop-blur-md sm:p-8 lg:col-span-7">
              <div className="flex items-center gap-3"><Landmark className="h-6 w-6 text-cyan-300" /><div><p className="font-mono text-xs tracking-wider text-cyan-400">GOVERNMENT BUYER INTAKE</p><h3 className="mt-1 text-xl font-semibold text-white">Procurement inquiry</h3></div></div>
              <IntakeForm kind="government" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
