/**
 * SOLVEX for Nonprofits application client.
 *
 * The Full-Build nonprofit application API is being built separately. This
 * module uses one configurable endpoint and never reports success unless that
 * API explicitly accepts the application.
 */

export const DEFAULT_NONPROFIT_APPLICATION_ENDPOINT =
  'https://solvex-kinetic-120-clone.onrender.com/public/nonprofit-applications';

export const NONPROFIT_APPLICATION_ENDPOINT =
  import.meta.env?.VITE_SOLVEX_NONPROFIT_APPLICATION_URL?.trim() ||
  DEFAULT_NONPROFIT_APPLICATION_ENDPOINT;

export const NONPROFIT_PROOF_MAX_BYTES = 5 * 1024 * 1024;
export const NONPROFIT_PROOF_ACCEPT = '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_PROOF_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
]);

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
      applicationId?: string;
    }
  | {
      status: 'not_open';
      message: string;
    }
  | {
      status: 'error';
      message: string;
    };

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
  if (country.length < 2 || country.length > 80) {
    errors.country = 'Enter the country where the organization is registered.';
  }
  if (registrationOrTaxExemptId.length < 2 || registrationOrTaxExemptId.length > 80) {
    errors.registrationOrTaxExemptId =
      'Enter a registration or tax-exempt ID, such as an EIN or 501(c)(3) identifier.';
  }
  if (!website) {
    errors.website = 'Enter the organization website.';
  } else {
    try {
      const parsed = new URL(website);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.website = 'Website must start with http:// or https://.';
      }
    } catch {
      errors.website = 'Enter a valid website URL.';
    }
  }
  if (contactName.length < 2 || contactName.length > 120) {
    errors.contactName = 'Enter a contact name (2 to 120 characters).';
  }
  if (!contactEmail || contactEmail.length > 254 || !EMAIL_PATTERN.test(contactEmail)) {
    errors.contactEmail = 'Enter a valid contact email address.';
  }
  if (missionSummary.length < 20 || missionSummary.length > 3000) {
    errors.missionSummary = 'Describe the mission in 20 to 3,000 characters.';
  }
  if (intendedUse.length < 20 || intendedUse.length > 3000) {
    errors.intendedUse = 'Describe the intended use of SOLVEX in 20 to 3,000 characters.';
  }
  if (!fields.consentAccepted) {
    errors.consentAccepted =
      'Confirm that you have read the privacy note and understand that free use requires review.';
  }
  if (fields.proofDocument) {
    if (fields.proofDocument.size > NONPROFIT_PROOF_MAX_BYTES) {
      errors.proofDocument = 'Proof-of-status document must be 5 MB or smaller.';
    } else if (
      fields.proofDocument.type &&
      !ALLOWED_PROOF_TYPES.has(fields.proofDocument.type)
    ) {
      errors.proofDocument = 'Upload a PDF, PNG, or JPEG proof-of-status document.';
    }
  }

  return errors;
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
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (isNotOpenStatus(response.status)) return 'not_open';
    if (response.ok || response.status === 401 || response.status === 403) return 'open';
    return 'unavailable';
  } catch {
    // A missing route currently returns a non-CORS 404, which browsers surface as
    // a network failure. Treat that as submissions not yet open.
    return 'not_open';
  }
}

export async function submitNonprofitApplication(
  fields: NonprofitApplicationFields,
  endpoint = NONPROFIT_APPLICATION_ENDPOINT,
  fetchImpl: typeof fetch = fetch
): Promise<NonprofitSubmitResult> {
  if (trim(fields.websiteTrap)) {
    return {
      status: 'error',
      message: 'The application could not be processed. Please review your entry.',
    };
  }

  const body = new FormData();
  body.set('organizationLegalName', trim(fields.organizationLegalName));
  body.set('country', trim(fields.country));
  body.set('registrationOrTaxExemptId', trim(fields.registrationOrTaxExemptId));
  body.set('website', trim(fields.website));
  body.set('contactName', trim(fields.contactName));
  body.set('contactEmail', trim(fields.contactEmail));
  body.set('missionSummary', trim(fields.missionSummary));
  body.set('intendedUse', trim(fields.intendedUse));
  body.set('consentAccepted', 'true');
  if (fields.proofDocument) {
    body.set('proofDocument', fields.proofDocument, fields.proofDocument.name);
  }

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body,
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
      | { accepted?: unknown; applicationId?: unknown; state?: unknown }
      | null;

    if (!response.ok || payload?.accepted !== true) {
      return {
        status: 'error',
        message:
          'The nonprofit application could not be delivered. It was not confirmed as received.',
      };
    }

    return {
      status: 'received',
      applicationId:
        typeof payload.applicationId === 'string' ? payload.applicationId : undefined,
    };
  } catch {
    return {
      status: 'not_open',
      message:
        'Nonprofit application submissions open soon. This application was not received.',
    };
  }
}
