/**
 * Response headers for the public uarefake.com site.
 * Render static sites apply these from render.yaml. The Node static server
 * applies the same values when the service runs `npm start`.
 */
export const PUBLIC_SITE_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "script-src 'self' 'wasm-unsafe-eval' https://solvex-kinetic-120-clone.onrender.com 'sha256-d38RuNHyfMxBVOvwC+JHsuF4HE5rPqwjIk4wb1999pc='",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https://solvex-kinetic-120-clone.onrender.com",
    "connect-src 'self' https://solvex-kinetic-120-clone.onrender.com",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ].join('; '),
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

export function applyPublicSiteHeaders(res) {
  for (const [name, value] of Object.entries(PUBLIC_SITE_HEADERS)) {
    res.setHeader(name, value);
  }
  res.removeHeader('X-Powered-By');
}
