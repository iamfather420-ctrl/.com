/**
 * SOLVEX for Nonprofits application client.
 *
 * Submits to Full-Build `POST /public/nonprofit-applications` using the public
 * contract in docs/contracts/NONPROFIT_APPLICATION_CLIENT.md. Success is shown
 * only when the API returns 202 with an application id and SUBMITTED status.
 */

export const DEFAULT_NONPROFIT_APPLICATION_ENDPOINT =
  'https://solvex-kinetic-120-clone.onrender.com/public/nonprofit-applications';

export function resolveNonprofitApplicationEndpoint(
  hostname = typeof window === 'undefined' ? '' : window.location.hostname,
  isDev = Boolean(import.meta.env?.DEV),
  override = import.meta.env?.VITE_SOLVEX_NONPROFIT_APPLICATION_URL?.trim()
): string {
  if (override) return override;
  if (isDev && (hostname === 'localhost' || hostname === '127.0.0.1')) {
    return '/nonprofit-applications';
  }
  return DEFAULT_NONPROFIT_APPLICATION_ENDPOINT;
}

export const NONPROFIT_APPLICATION_ENDPOINT = resolveNonprofitApplicationEndpoint();

export const NONPROFIT_PROOF_MAX_BYTES = 512 * 1024;
export const NONPROFIT_PROOF_ACCEPT = '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COUNTRY_PATTERN = /^[A-Za-z]{2}$/;
const HTTPS_WEBSITE_PATTERN = /^https:\/\/[A-Za-z0-9.-]+\.[A-Za-z]{2,}(\/.*)?$/;
const ALLOWED_PROOF_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);

export interface NonprofitApplicationFields {
  organizationLegalName: string;
  country: string;
  registrationOrTaxExemptId: string;
  website: string;
  contactName: string;
  contactEmail: string;
  missionSummary: string;
  intendedUse: string;
  consentAccepted: boolean;
  proofDocument: File | null;
  websiteTrap: string;
}

export type NonprofitApplicationErrors = Partial<
  Record<keyof Omit<NonprofitApplicationFields, 'websiteTrap' | 'proofDocument'> | 'proofDocument', string>
>;

export type NonprofitEndpointAvailability = 'checking' | 'open' | 'not_open' | 'unavailable';

export type NonprofitSubmitResult =
  | {
      status: 'received';
      applicationId: string;
      statusToken: string;
    }
  | {
      status: 'not_open';
      message: string;
    }
  | {
      status: 'error';
      message: string;
    };

interface NonprofitSubmitPayload {
  organizationLegalName: string;
  country: string;
  registrationId: string;
  website?: string;
  contactName: string;
  contactEmail: string;
  missionSummary: string;
  intendedUse: string;
  companyWebsite: string;
  proofDocument?: {
    fileName: string;
    contentType: string;
    contentBase64: string;
  };
}

function trim(value: string): string {
  return value.trim();
}

export function validateNonprofitApplication(
  fields: NonprofitApplicationFields
): NonprofitApplicationErrors {
  const errors: NonprofitApplicationErrors = {};
  const organizationLegalName = trim(fields.organizationLegalName);
  const country = trim(fields.country);
  const registrationOrTaxExemptId = trim(fields.registrationOrTaxExemptId);
  const website = trim(fields.website);
  const contactName = trim(fields.contactName);
  const contactEmail = trim(fields.contactEmail);
  const missionSummary = trim(fields.missionSummary);
  const intendedUse = trim(fields.intendedUse);

  if (organizationLegalName.length < 2 || organizationLegalName.length > 200) {
    errors.organizationLegalName = 'Enter the organization legal name (2 to 200 characters).';
  }
  if (!COUNTRY_PATTERN.test(country)) {
    errors.country = 'Enter the two-letter ISO country code, such as US.';
  }
  if (registrationOrTaxExemptId.length < 3 || registrationOrTaxExemptId.length > 64) {
    errors.registrationOrTaxExemptId =
      'Enter a registration or tax-exempt ID, such as an EIN or 501(c)(3) identifier.';
  }
  if (website && (website.length > 300 || !HTTPS_WEBSITE_PATTERN.test(website))) {
    errors.website = 'Website must be an https:// URL, or left blank.';
  }
  if (contactName.length < 2 || contactName.length > 120) {
    errors.contactName = 'Enter a contact name (2 to 120 characters).';
  }
  if (!contactEmail || contactEmail.length > 254 || !EMAIL_PATTERN.test(contactEmail)) {
    errors.contactEmail = 'Enter a valid contact email address.';
  }
  if (missionSummary.length < 20 || missionSummary.length > 4000) {
    errors.missionSummary = 'Describe the mission in 20 to 4,000 characters.';
  }
  if (intendedUse.length < 20 || intendedUse.length > 4000) {
    errors.intendedUse = 'Describe the intended use of SOLVEX in 20 to 4,000 characters.';
  }
  if (!fields.consentAccepted) {
    errors.consentAccepted =
      'Confirm that you have read the privacy note and understand that free use requires review.';
  }
  if (fields.proofDocument) {
    if (fields.proofDocument.size < 1 || fields.proofDocument.size > NONPROFIT_PROOF_MAX_BYTES) {
      errors.proofDocument = 'Proof-of-status document must be 512 KB or smaller.';
    } else if (
      fields.proofDocument.type &&
      !ALLOWED_PROOF_TYPES.has(fields.proofDocument.type)
    ) {
      errors.proofDocument = 'Upload a PDF, PNG, or JPEG proof-of-status document.';
    }
  }

  return errors;
}

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function buildNonprofitApplicationPayload(
  fields: NonprofitApplicationFields
): Promise<NonprofitSubmitPayload> {
  const website = trim(fields.website);
  const payload: NonprofitSubmitPayload = {
    organizationLegalName: trim(fields.organizationLegalName),
    country: trim(fields.country).toUpperCase(),
    registrationId: trim(fields.registrationOrTaxExemptId),
    contactName: trim(fields.contactName),
    contactEmail: trim(fields.contactEmail),
    missionSummary: trim(fields.missionSummary),
    intendedUse: trim(fields.intendedUse),
    companyWebsite: fields.websiteTrap,
  };
  if (website) payload.website = website;
  if (fields.proofDocument) {
    payload.proofDocument = {
      fileName: fields.proofDocument.name,
      contentType: fields.proofDocument.type,
      contentBase64: await fileToBase64(fields.proofDocument),
    };
  }
  return payload;
}

function isNotOpenStatus(status: number): boolean {
  return status === 404 || status === 405 || status === 501;
}

export async function probeNonprofitApplicationEndpoint(
  endpoint = NONPROFIT_APPLICATION_ENDPOINT,
  fetchImpl: typeof fetch = fetch
): Promise<NonprofitEndpointAvailability> {
  try {
    const response = await fetchImpl(endpoint, {
      method: 'OPTIONS',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (isNotOpenStatus(response.status)) return 'not_open';
    if (response.ok || response.status === 204) return 'open';
    return 'unavailable';
  } catch {
    return 'unavailable';
  }
}

function rejectionMessage(state: unknown): string {
  if (typeof state === 'string' && state.trim()) {
    return `The nonprofit application was not accepted (${state}). It was not received.`;
  }
  return 'The nonprofit application could not be delivered. It was not confirmed as received.';
}

export async function submitNonprofitApplication(
  fields: NonprofitApplicationFields,
  endpoint = NONPROFIT_APPLICATION_ENDPOINT,
  fetchImpl: typeof fetch = fetch
): Promise<NonprofitSubmitResult> {
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(await buildNonprofitApplicationPayload(fields)),
      cache: 'no-store',
    });

    if (isNotOpenStatus(response.status)) {
      return {
        status: 'not_open',
        message:
          'Nonprofit application submissions open soon. This application was not received.',
      };
    }

    const payload = (await response.json().catch(() => null)) as
      | {
          accepted?: unknown;
          applicationId?: unknown;
          statusToken?: unknown;
          status?: unknown;
          state?: unknown;
        }
      | null;

    if (
      response.status === 202 &&
      payload?.accepted === true &&
      payload.status === 'SUBMITTED' &&
      typeof payload.applicationId === 'string' &&
      payload.applicationId.length > 0 &&
      typeof payload.statusToken === 'string' &&
      payload.statusToken.length > 0
    ) {
      return {
        status: 'received',
        applicationId: payload.applicationId,
        statusToken: payload.statusToken,
      };
    }

    return {
      status: 'error',
      message: rejectionMessage(payload?.state),
    };
  } catch {
    return {
      status: 'error',
      message:
        'The nonprofit application service could not be reached. This application was not received.',
    };
  }
}

export const NONPROFIT_RECEIPT_STORAGE_KEY = 'solvex.nonprofit.applicationReceipt';
export const NONPROFIT_STATUS_POLL_INITIAL_MS = 2000;
export const NONPROFIT_STATUS_POLL_MAX_MS = 30000;

export type NonprofitReviewStatus = 'SUBMITTED' | 'APPROVED' | 'REJECTED';

export interface NonprofitApplicationReceipt {
  applicationId: string;
  statusToken: string;
}

export type NonprofitStatusResult =
  | {
      ok: true;
      applicationId: string;
      status: NonprofitReviewStatus;
      reviewReason: string | null;
    }
  | {
      ok: false;
      message: string;
    };

export function nextNonprofitStatusPollDelayMs(attempt: number): number {
  const safeAttempt = Number.isFinite(attempt) ? Math.max(0, Math.floor(attempt)) : 0;
  return Math.min(
    NONPROFIT_STATUS_POLL_MAX_MS,
    NONPROFIT_STATUS_POLL_INITIAL_MS * 2 ** safeAttempt
  );
}

export function isTerminalNonprofitStatus(status: string): boolean {
  return status === 'APPROVED' || status === 'REJECTED';
}

export function buildNonprofitStatusUrl(
  endpoint: string,
  applicationId: string,
  statusToken: string
): string {
  const root = endpoint.replace(/\/$/, '');
  const params = new URLSearchParams({ statusToken });
  return `${root}/${encodeURIComponent(applicationId)}/status?${params.toString()}`;
}

function isReviewStatus(value: unknown): value is NonprofitReviewStatus {
  return value === 'SUBMITTED' || value === 'APPROVED' || value === 'REJECTED';
}

export async function fetchNonprofitApplicationStatus(
  receipt: NonprofitApplicationReceipt,
  endpoint = NONPROFIT_APPLICATION_ENDPOINT,
  fetchImpl: typeof fetch = fetch
): Promise<NonprofitStatusResult> {
  try {
    const response = await fetchImpl(
      buildNonprofitStatusUrl(endpoint, receipt.applicationId, receipt.statusToken),
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      }
    );
    const payload = (await response.json().catch(() => null)) as
      | {
          applicationId?: unknown;
          status?: unknown;
          reviewReason?: unknown;
          state?: unknown;
        }
      | null;

    if (
      response.ok &&
      typeof payload?.applicationId === 'string' &&
      payload.applicationId.length > 0 &&
      isReviewStatus(payload.status)
    ) {
      return {
        ok: true,
        applicationId: payload.applicationId,
        status: payload.status,
        reviewReason:
          payload.status === 'REJECTED' && typeof payload.reviewReason === 'string'
            ? payload.reviewReason
            : null,
      };
    }

    const state = typeof payload?.state === 'string' ? payload.state : `HTTP_${response.status}`;
    return {
      ok: false,
      message: `The application status could not be read (${state}).`,
    };
  } catch {
    return {
      ok: false,
      message: 'The application status service could not be reached.',
    };
  }
}

function canUseStorage(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): storage is Pick<
  Storage,
  'getItem' | 'setItem' | 'removeItem'
> {
  return Boolean(storage);
}

export function saveNonprofitApplicationReceipt(
  receipt: NonprofitApplicationReceipt,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage
): void {
  if (!canUseStorage(storage)) return;
  storage.setItem(
    NONPROFIT_RECEIPT_STORAGE_KEY,
    JSON.stringify({
      applicationId: receipt.applicationId,
      statusToken: receipt.statusToken,
    })
  );
}

export function loadNonprofitApplicationReceipt(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage
): NonprofitApplicationReceipt | null {
  if (!canUseStorage(storage)) return null;
  try {
    const raw = storage.getItem(NONPROFIT_RECEIPT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NonprofitApplicationReceipt>;
    if (
      typeof parsed.applicationId === 'string' &&
      parsed.applicationId.length > 0 &&
      typeof parsed.statusToken === 'string' &&
      parsed.statusToken.length > 0
    ) {
      return {
        applicationId: parsed.applicationId,
        statusToken: parsed.statusToken,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function clearNonprofitApplicationReceipt(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage
): void {
  if (!canUseStorage(storage)) return;
  storage.removeItem(NONPROFIT_RECEIPT_STORAGE_KEY);
}
