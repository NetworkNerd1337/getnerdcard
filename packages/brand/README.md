# @nerdcard/brand

Design tokens and font faces for NerdCard. The palette is dark navy, cyan, and electric blue, with a small orange accent taken from the circuit monogram.

Hostinger builds one app directory at a time and does not install sibling packages. `apps/web` and `apps/app` each keep a copy of `tokens.css` and `fonts.css`. `node scripts/check-brand.mjs` fails when those copies drift.

Fonts are the Latin subsets of Outfit and IBM Plex (Sans and Mono), both under the SIL Open Font License 1.1.
