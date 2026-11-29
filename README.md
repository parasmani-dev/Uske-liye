# Anatomy4U

An interactive anatomy atlas with nine 3D specimens, labeling quizzes, and content in English and Hindi.

## Local development

Use Node.js 22.13 or later.

```sh
npm ci
npm run dev
npm test
npm run lint
npm run i18n:audit
```

The root URL redirects to the English landing page at `/en`. The Hindi landing page is at `/hi`. The organ viewer lives at `/en/explore` and `/hi/explore`. The shared organ catalog defines the models, comparison pairs, and hotspot locations.

The test command builds with Vinext and runs the server-rendering and viewer regression tests. Use the Next.js build command for the Vercel target. Vinext uses the cached fonts when available.

## Anatomy references

The separate Body Atlas at `/en/body` and `/hi/body` uses all 2,234 meshes from the India-built ImliStack Body Atlas 3D. The adult male geometry originates from BodyParts3D © The Database Center for Life Science, Japan. Anatomy4U repacks the reference into six layers that load as needed, applies its materials, and fits its textured lung specimen into the chest. The nine linked organ viewers use the existing detailed specimens. [Pinned upstream attribution](https://raw.githubusercontent.com/ImliStack/Body-Atlas-3D/b0e04f6e058c767d51c1529369b7545315c5c6bd/public/ATTRIBUTION.md) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

To reproduce the packs, stage the pinned release's `public/models/atlas.json` and `body-*.bin.gz` files, plus the GitHub commit response as `revision.json`, in one directory. Run `node scripts/import-body-atlas.mjs <directory>`.

The atlas uses approximate adult measurements and educational illustrations. Labels in the spatial quizzes refer to landmarks that can be seen on the shipped models.

- Heart and lungs. [Heart anatomy](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy) · [Cardiac electrical activity](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-2-cardiac-muscle-and-electrical-activity) · [Lung anatomy](https://openstax.org/books/anatomy-and-physiology-2e/pages/22-2-the-lungs)
- Brain and eye. [Cerebral metabolism](https://www.ncbi.nlm.nih.gov/books/NBK551718/) · [National Eye Institute](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work) · [Corneal oxygenation](https://www.ncbi.nlm.nih.gov/books/NBK234101/) · [Bony orbit](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-2-the-skull)
- Liver, intestine, and pancreas. [Accessory digestive organs](https://openstax.org/books/anatomy-and-physiology-2e/pages/23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder) · [Small and large intestines](https://openstax.org/books/anatomy-and-physiology-2e/pages/23-5-the-small-and-large-intestines)
- Kidneys and skin. [Kidney anatomy](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-3-gross-anatomy-of-the-kidney) · [Urine formation](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-5-physiology-of-urine-formation) · [Skin layers](https://openstax.org/books/anatomy-and-physiology-2e/pages/5-1-layers-of-the-skin) · [Reference adult tissue masses](https://journals.sagepub.com/doi/10.1177/0146645319893605)

## Optional Cloudflare bindings

The hosting manifest declares optional D1 and R2 bindings. The database schema starts empty, and the example folder contains an opt-in Notes route and schema. Use `npm run db:generate` after adding tables to the active schema.

The optional ChatGPT sign-in helpers read identity headers injected by the hosting platform. Mark pages that require per-request identity as dynamic. Use the hosting platform’s access policy for workspace membership.
