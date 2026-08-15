# Figma Authoring

Portfolio Core owns the canonical generic CMS main components. Barton Portfolio consumes that publishing contract with component instances and may add separate `Barton / ...` components for personal/custom presentation.

Figma case-study templates are WYSIWYG authoring surfaces that visually correspond to the live Astro components. Designers should see a credible approximation of the published case-study page, not a schema diagram or developer-facing form.

Current generic components:

- `CMS / Project Hero`
- `CMS / Text`
- `CMS / Image`
- `CMS / Image Pair`
- `CMS / Gallery`
- `CMS / Video`
- `CMS / Quote`
- `CMS / Spacer`

Current meaningful variants:

- `CMS / Text`: `size = body | large`
- `CMS / Image`: `layout = contained | wide | full`
- `CMS / Spacer`: `size = small | medium | large`

Page templates must be assembled from CMS component instances only. Do not detach CMS instances in templates or demo projects. Component instances define the section type, and component properties define supported layout behavior. Top-to-bottom instance order in the Figma case-study frame defines the eventual MDX order.

Media components expose visible-when-empty Figma Slots for designer-supplied visuals. Designers place project imagery into Slots; canonical Portfolio Core main components should not contain baked-in fake visuals, generated mockups, dotted-line placeholders, or project-specific photography.

Project metadata should remain machine-readable through component properties, hidden/internal metadata layers, plugin data, or similarly stable Figma-native structure. CMS identifiers and content tags belong in component names, layer names, variants, component properties, Slots, or metadata, and should not dominate the visible design.

Astro owns semantic HTML, accessibility, responsive behavior, production CSS, and animation implementation. Figma owns visual authoring, content order, and exportable project visuals.
