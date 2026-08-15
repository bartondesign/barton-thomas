# Architecture

This repository is Barton's personal portfolio production site. It also contains a reusable publishing core that may later be extracted.

```text
Portfolio Core in Figma
-> future publisher/plugin
-> structured MDX, assets, and tokens
-> Astro content collections
-> static HTML
```

Generic code lives in `src/components/cms`, `src/styles/tokens.css`, and the content schema. Barton-specific pages, content, and bespoke presentation live in `src/pages`, `src/content/projects`, `src/components/barton`, and `src/styles/barton.css`.

The publisher/plugin is intentionally not implemented yet. This phase proves the contract manually with one MDX project.
