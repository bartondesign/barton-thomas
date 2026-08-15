# Figma Authoring

Portfolio Core owns the canonical generic CMS main components. Barton Portfolio consumes that publishing contract with component instances and may add separate `Barton / ...` components for personal/custom presentation.

Figma case-study templates are WYSIWYG authoring surfaces that visually correspond to the live Astro components. Designers should see a credible approximation of the published case-study page, not a schema diagram or developer-facing form.

Current generic components:

- `CMS / Project Hero`
- `CMS / Section`
- `CMS / Text`
- `CMS / Image`
- `CMS / Image Pair`
- `CMS / Gallery`
- `CMS / Video`
- `CMS / Quote`
- `CMS / Spacer`

Current meaningful variants:

- `CMS / Text`: `size = body | large`
- `CMS / Image`: `Width = Contained | Wide | Full`; `Media = Center | Bottom | Full Bleed`
- `CMS / Spacer`: `size = small | medium | large`

Page templates must be assembled from CMS component instances only. Do not detach CMS instances in templates or demo projects. `CMS / Section` owns the section `#h2`, and its `Content Slot` owns the ordered CMS component instances for that section. Top-to-bottom instance order in the Figma hierarchy defines publishing order.

Media components expose visible-when-empty Figma Slots for designer-supplied visuals. Exportable visual Slots are named `#export`; designers place project imagery into Slots but do not maintain filenames in layer names. The future publisher generates filenames from page slug, section slug, and visual order.

Media containers are presentation only: they own background, padding, alignment, radius, aspect behavior, and clipping. The `#export` Slot owns the artwork, photography, UI mockup, or transparent visual asset that will be exported. `Asset Mode = Shared | Themed` controls whether the future publisher exports one shared asset or Light/Dark variants.

Project metadata should remain machine-readable through component properties, hidden/internal metadata layers, plugin data, or similarly stable Figma-native structure. CMS identifiers and content tags belong in component names, layer names, variants, component properties, Slots, or metadata, and should not dominate the visible design.

Astro owns semantic HTML, accessibility, responsive behavior, production CSS, and animation implementation. Figma owns visual authoring, content order, and exportable project visuals.
