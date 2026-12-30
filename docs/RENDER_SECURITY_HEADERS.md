# Render security headers for uarefake.com

The live site is served as a Render static site. Static sites do not run `npm start`, and Render does not parse Cloudflare-style `_headers` files. Response headers must be configured on the Render service (Dashboard Settings > Headers) or through a linked Render Blueprint.

Add these rules under the static site Settings > Headers, path `/*`:

| Header | Value |
| --- | --- |
| Strict-Transport-Security | `max-age=31536000; includeSubDomains` |
| Content-Security-Policy | `default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; script-src 'self' 'wasm-unsafe-eval' https://solvex-kinetic-120-clone.onrender.com 'sha256-d38RuNHyfMxBVOvwC+JHsuF4HE5rPqwjIk4wb1999pc='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob: https://solvex-kinetic-120-clone.onrender.com; connect-src 'self' https://solvex-kinetic-120-clone.onrender.com; worker-src 'self' blob:; manifest-src 'self'` |
| X-Frame-Options | `DENY` |
| X-Content-Type-Options | `nosniff` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | `camera=(self), microphone=(self), geolocation=(), payment=(), usb=()` |

The same values are in `scripts/security-headers.mjs`. If the service is later run as a Node web service with `npm start`, `scripts/serve-public.mjs` sends them.

The Content-Security-Policy allows the Kinetic backend, Daisy audio blobs, Google Fonts, and camera/microphone for this origin only. The inline JSON-LD block in `index.html` is allowed by hash. Changing that block requires updating the hash.
