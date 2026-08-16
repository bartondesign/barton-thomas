# Publisher V0

Publisher V0 proves the local Figma-to-Astro loop for the Portfolio Core contract. It is a development workflow, not a packaged Community plugin.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Build the Figma plugin:

   ```bash
   npm run plugin:build
   ```

3. In Figma, import the development plugin from:

   ```text
   figma-plugin/manifest.json
   ```

4. Start the localhost publisher bridge:

   ```bash
   npm run publisher:server
   ```

5. Start Astro:

   ```bash
   npm run dev
   ```

6. In Portfolio Core, select one case-study frame such as:

   ```text
   Demo / Northstar
   ```

7. Run the plugin. Validation runs automatically, and the top of the plugin shows connection, selected frame, target path, Review accessibility, and Publish.

8. Click Review accessibility to scroll to the accessibility cards. Enter alt text or mark an image Decorative, then Apply individual card changes.

9. Click Confirm changes to return to the top when the review pass is done, then Publish when ready. Inspect the local Git diff in GitHub Desktop.

Publish provides immediate pressed/running feedback and returns to a usable state after success or failure. Publish always performs a fresh validation before exporting or writing files. Validation issues are advisory unless they represent a true technical blocker, such as no selected project frame, an unavailable publisher bridge, an unsafe output path, or a failed filesystem write.

## Local Bridge

The bridge binds to:

```text
http://localhost:3847
```

Endpoints:

```text
GET /health
POST /publish
```

The writer accepts only paths beneath:

```text
src/content/projects/
```

It writes generated MDX, PNG assets, and `.portfolio-publish.json`. On later publishes it removes only stale files recorded in the previous manifest.

## Accessibility Editing

Each exportable visual should have an accessibility treatment before publishing. Informative visuals use the plain-text description entered in the plugin. Decorative visuals must be explicitly marked Decorative and publish with `alt=""`.

The plugin surfaces accessibility through the Review accessibility action:

```text
8 images checked
5 have alt text
1 decorative
2 need attention
```

Review accessibility scrolls to compact editor cards, including a local thumbnail exported from the actual `#export` visual and a human-friendly section/image label. Designers enter normal human-readable alt text or select Decorative, then Apply. Apply writes the result back to stable plugin data on the semantic visual and mirrors to an existing `#alt` text field only when one is available.

The editor preserves typed draft alt text if Apply, automatic validation, or Publish fails. Designers do not need to type `#alt`, hashtags, filenames, metadata syntax, or special formatting.

Confirm changes runs a quiet validation refresh, preserves unsaved drafts, scrolls back to the top, and marks the review pass complete. No external AI service, API key, account setup, or billing is required.

## Export Rules

Publisher V0 exports PNG assets from `#export` Slot contents only. Shared assets generate one file. Themed assets generate `_light.png` and `_dark.png` files after switching the Portfolio Core theme mode and restoring the original mode.

Current limitations:

- Missing accessibility treatment is reported during Validate but does not block Publish. Unresolved images publish with `alt=""` rather than invented descriptive text.
- Missing section headings are reported with the documented fallback naming behavior.
- Invalid Asset Mode values are reported and normalized to `Shared` when possible.
