# Demo Alpha Findings

## Working well

- The current content collection schema supports the Northstar fixture metadata without changes.
- The generic CMS component vocabulary can represent the full demo sequence: project hero, large text, body text, contained image, wide image, full image, image pair, gallery, video, quote, and spacer.
- Stable authoring identifiers are documented in Figma layer names using the `cms/*` convention, including `cms/project-hero`, `cms/text | size=large`, `cms/text | size=body`, `cms/image | layout=contained`, `cms/image | layout=wide`, `cms/image | layout=full`, `cms/image-pair`, `cms/gallery`, `cms/video`, `cms/quote`, and `cms/spacer | size=small|medium|large`.

## Potential schema gaps

- `featuredOrder` is optional in the schema, which works for this fixture because `featured` is `false`.
- The project-level `accent` field is accepted by the schema, but the current route/layout does not yet apply it as a per-project theme override.

## Potential component gaps

- `VideoBlock` can render a real video or a generic placeholder, but it does not currently support a poster-only placeholder state.
- `TextBlock` has size variants but no explicit heading prop, so section-heading patterns currently need ordinary MDX text or a future component decision.
