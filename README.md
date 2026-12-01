# Factual Horizons

Bilingual static article site for `horizons.arcfield.studio`, built with plain HTML, CSS and JavaScript.

## Deployment

The public GitHub repository is `arcfieldstudio/factual-horizons`. GitHub Pages publishes the repository root from `main`; `CNAME` declares `horizons.arcfield.studio`.

At Name.com, add a CNAME record with host `horizons` and answer `arcfieldstudio.github.io`. Keep the root domain and existing mail records unchanged. GitHub Pages can issue HTTPS after the DNS record resolves.

## Content

- German and English home pages are maintained as static counterparts. The browser language selects the default; readers can switch languages.
- The home page lists published articles only. Contact details are available through the imprint.
- The four article pages contain German originals and English translations prepared from scanned PDFs with OCR. Proof the text against the PDFs before substantive editorial revision; the PDFs did not include bibliographies.
- Article source notes identify the limits of the supplied material.

## Local preview

Open `index.html` directly or use a static file server. No build step or package installation is needed.
