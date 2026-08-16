# Publishing Contract

Portfolio Core defines the generic Figma authoring contract. Publisher V0 will later read selected Figma project frames and generate MDX plus assets for the local Astro repository.

## Page Identity

A selected top-level project frame name defines the information architecture. For example:

```text
Projects / Design systems / Gravity
```

represents `Projects > Design systems > Gravity`. The final segment is the page slug source, so `Gravity` becomes `gravity`.

## Slug Normalization

Use one shared normalization algorithm for page names, section names, and generated filenames:

- lowercase
- trim whitespace
- normalize separators such as `+`, `/`, and `&` to word breaks
- remove punctuation
- convert spaces and separators to hyphens
- collapse repeated hyphens
- remove leading and trailing hyphens

Examples:

```text
Gravity -> gravity
iOS Documentation -> ios-documentation
AI + Design Systems -> ai-design-systems
What's New? -> whats-new
Motion / Animation -> motion-animation
UI & Accessibility -> ui-accessibility
```

## Section Identity

Case-study content is grouped by `CMS / Section` instances. Each section contains an editable `#h2` text layer and a visible `Content Slot` for ordered CMS component instances.

The `#h2` text determines the section slug. If a section with exportable visuals has no usable `#h2`, Publisher V0 should issue a visible validation warning and fall back to `section-01`, `section-02`, based on page order.

## Text Semantics

The initial supported text tags are:

```text
#h1
#h2
#h3
#body
#ul
#ol
#quote
#caption
#label
```

These are layer names on authored text. Lists must preserve list semantics in MDX, using `<ul>/<ol>` and `<li>` or equivalent Markdown/MDX syntax.

## Visual Export

Exportable visual Slots are universally named:

```text
#export
```

Designers do not maintain filenames in layer names. Publisher V0 exports Slot contents only; surrounding media containers are presentation and are recreated responsively by Astro/CSS.

## Visual Accessibility

Each semantic exportable visual has one accessibility treatment stored on the semantic export/media node. Informative visuals publish the stored plain-text alt value. Intentionally decorative visuals publish an empty alt value.

```text
portfolioAltText = An old city street somewhere in Europe.
portfolioAltState = informative

or

portfolioAltText =
portfolioAltState = decorative
```

Existing `#alt` text fields remain a compatibility source and may be mirrored when writable, but designers should not need to type layer tags, filenames, metadata syntax, or special formatting into the plugin editor. Themed Light/Dark exports share one accessibility treatment.

## Automatic Filenames

Filenames are generated from the current hierarchy and visual order:

```text
{page-slug}-{section-slug}-{index}
```

The index is two digits and recalculates from current visual order inside the owning `CMS / Section`.

Shared asset example:

```text
gravity-ios-documentation-01.png
```

Themed asset examples:

```text
gravity-ios-documentation-01_light.png
gravity-ios-documentation-01_dark.png
```

## Media Properties

`CMS / Image` exposes independent controls:

```text
Width = Contained | Wide | Full
Media = Center | Bottom | Full Bleed
Asset Mode = Shared | Themed
```

`CMS / Image Pair`, `CMS / Gallery`, and `CMS / Video` also expose Asset Mode where applicable. `Shared` exports once. `Themed` exports Light and Dark versions.

For Themed assets, Publisher V0 should remember the current explicit mode, switch to Light, export the `#export` Slot contents, switch to Dark, export again, then restore the original mode.

## Ordering And Identity

Figma hierarchy is the content hierarchy. Top-to-bottom Auto Layout order determines MDX section order and visual export order.

Future publisher tooling may assign stable hidden plugin data to each `#export` Slot, such as `assetId = stable-generated-id`, for diff behavior. That hidden ID must not determine the human-readable filename.
