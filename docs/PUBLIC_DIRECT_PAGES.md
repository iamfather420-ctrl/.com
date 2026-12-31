# Public legal and marketplace links

The public build generates explicit static files for these pages:

- /privacy.html, /terms.html, /refund.html, and /license.html
- /store.html, which opens the existing marketplace section
- /product.html?slug=<slug>, which reads only the authoritative published catalog

The homepage also supports legal fragments such as /#privacy and product links
such as /?product=<slug>. These work on the existing Render static site without
additional routing configuration.

To serve the canonical extensionless paths on Render, add these rewrite rules
to solvex-public-site:

| Source | Destination |
| --- | --- |
| /privacy | /privacy.html |
| /terms | /terms.html |
| /refund | /refund.html |
| /license | /license.html |
| /store | /store.html |
| /marketplace/products/* | /product.html |

Legal text remains the existing draft pending owner approval. A product page
does not authorize execution, publication, or payment.
