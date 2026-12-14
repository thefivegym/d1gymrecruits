# Photo + Score redesign: PREVIEW ONLY

Self-contained copy of the Pro Story Studio at /pro-score-preview/ (noindex, no sign-in, no API calls, nothing saved).
The live studio (/pro/) is not touched.

If approved, go live by copying these two files into /pro/ and bumping their ?v=:
- score-card.js  (score overlay engine: font, opacity, size, color, shadow, drag, no white box)
- index.html     (the Score step form: Score / Font / Style / Meet & Date tabs)

pro.js and pro.css need no changes. The only differences in this folder's pro.js and index.html besides the above are the
lines marked PREVIEW ONLY (demo login bypass, asset paths).
