# Anatomy4U

Anatomy4U is an illustrated, interactive anatomy atlas in **English and Hindi**. Explore nine 3D organ models, see where each organ sits in the body, and connect what you see to how the organ works.

![Anatomy4U cover illustration featuring a detailed human heart](public/anatomy4u-og.png)

## What you can do

- **Explore nine organs.** Rotate and zoom the Heart, Brain, Lungs, Liver, Kidneys, Eye, Intestine, Pancreas, and Skin. Select a labeled structure, watch a function animation on the same model, or practice identifying landmarks in a quiz.
- **Use the whole-body atlas.** Explore six layers covering organs, skeleton, muscles, blood vessels, nerves, and skin. Pick a region or an individual structure to focus the view.
- **Follow a lesson or a body system.** Read illustrated lessons on anatomy and function, look at tissue in more detail, or see how an organ connects to the rest of the body.
- **Compare any two organs.** Work with two independent 3D viewers and compare function, location, size, weight, blood supply, tissue, and labeled structures in aligned rows.

## Run locally

Install **Node.js 22.13 or later**, then run the following in a terminal.

```sh
git clone https://github.com/parasmani-dev/Uske-liye.git
cd Uske-liye
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The root redirects to English at `/en`. To start in Hindi, open [localhost:3000/hi](http://localhost:3000/hi). Use a browser with hardware acceleration for the 3D viewers.

## Pages

The examples use English. Replace `/en` with `/hi` to open the equivalent page in Hindi.

| Page | Example path | What to find there |
| --- | --- | --- |
| Home | `/en` | Featured organs and a short guide to learning with the atlas |
| Explore | `/en/explore?organ=heart` | A 3D specimen, structure labels, an animation, and a quiz |
| Body Atlas | `/en/body?organ=heart` | The selected organ in the whole-body atlas |
| Systems | `/en/systems`, `/en/systems/heart` | System summaries, organ locations, and connections |
| Lessons | `/en/lessons`, `/en/lessons/brain` | Detailed structures, function, and tissue illustrations |
| Library | `/en/library` | All nine illustrated organ cards |
| Compare | `/en/compare?organ=heart&with=brain` | Two 3D models and an aligned comparison table |

## Development and builds

The project uses React, TypeScript, Next.js App Router conventions, and Three.js. Vinext runs local development and the production build used by the test suite.

The Next.js build downloads its fonts through Google Fonts. Run that build with network access.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create the Vinext production build |
| `npm run build:next` | Create the Next.js production build configured in [vercel.json](vercel.json) |
| `npm test` | Build with Vinext, then run route, viewer, animation, and quiz regression tests |
| `npm run lint` | Run ESLint |
| `npm run i18n:audit` | Check translation coverage, placeholders, and organ structure IDs |
| `npm run i18n:export` | Export translation files to `outputs/i18n/` |

### Code and content

| Location | Responsibility |
| --- | --- |
| [`app/[locale]/`](app/%5Blocale%5D) | Localized pages and route validation |
| [`app/components/`](app/components) | Page layouts, controls, and viewer components |
| [`app/lib/anatomy-data.ts`](app/lib/anatomy-data.ts) | Organ IDs, model files, landmarks, and default comparison pairs |
| [`app/lib/three/`](app/lib/three), [`app/lib/body-anatomy.ts`](app/lib/body-anatomy.ts) | Rendering, model loading, animation, and Body Atlas study groups |
| [`app/i18n/`](app/i18n) | English and Hindi interface text, organ facts, lessons, and system details |
| [`public/anatomy/`](public/anatomy), [`public/models/`](public/models), [`public/body-atlas/`](public/body-atlas) | Illustrations, organ models, and whole-body layer packs |

For anatomy content changes, update both language dictionaries and run the translation audit and tests.

### Optional hosting features

The atlas runs locally with the optional Cloudflare D1 and R2 bindings disabled in [`.openai/hosting.json`](.openai/hosting.json). The [D1 example](examples/d1) shows how to add a schema-backed resource. Run `npm run db:generate` after adding tables to the active schema.

The optional ChatGPT sign-in helpers read identity headers supplied by the hosting platform. Render pages that depend on request identity dynamically. [Sign-in helpers](app/chatgpt-auth.ts)

## Anatomy sources and asset credits

The Body Atlas repacks **2,234 meshes** from ImliStack Body Atlas 3D into six layers that load as needed. The adult male reference geometry originates from **BodyParts3D**, © The Database Center for Life Science, under the Creative Commons Attribution 4.0 license. Anatomy4U supplies its own study groups and materials and uses its detailed lung specimen in the whole-body view. [Model credits and pinned upstream revision](public/body-atlas/ATTRIBUTION.md) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The layer packs are included. To regenerate them, put the pinned source's `public/models/atlas.json` and `body-*.bin.gz` files in one directory. Add the GitHub commit response as `revision.json` in the same directory, then run the importer.

```sh
node scripts/import-body-atlas.mjs path/to/source-directory
```

The importer writes the layer packs and updates the Body Atlas metadata. Organ measurements are approximate adult values, and quiz landmarks correspond to structures shown on the models.

- Heart and lungs. [Heart anatomy](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy) · [Cardiac electrical activity](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-2-cardiac-muscle-and-electrical-activity) · [Lung anatomy](https://openstax.org/books/anatomy-and-physiology-2e/pages/22-2-the-lungs)
- Brain and eye. [Central nervous system](https://openstax.org/books/anatomy-and-physiology-2e/pages/13-2-the-central-nervous-system) · [Cerebral metabolism](https://www.ncbi.nlm.nih.gov/books/NBK551718/) · [How the eyes work](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work) · [Corneal oxygenation](https://www.ncbi.nlm.nih.gov/books/NBK234101/) · [Bony orbit](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-2-the-skull)
- Liver, intestine, and pancreas. [Accessory digestive organs](https://openstax.org/books/anatomy-and-physiology-2e/pages/23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder) · [Small and large intestines](https://openstax.org/books/anatomy-and-physiology-2e/pages/23-5-the-small-and-large-intestines) · [Endocrine pancreas](https://openstax.org/books/anatomy-and-physiology-2e/pages/17-9-the-endocrine-pancreas)
- Kidneys and skin. [Kidney anatomy](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-3-gross-anatomy-of-the-kidney) · [Urine formation](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-5-physiology-of-urine-formation) · [Skin layers](https://openstax.org/books/anatomy-and-physiology-2e/pages/5-1-layers-of-the-skin) · [Reference adult tissue masses](https://journals.sagepub.com/doi/10.1177/0146645319893605)
