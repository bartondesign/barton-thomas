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

7. Run the plugin, click Validate, inspect the target path and generated filenames, then click Publish.

8. Inspect the local Git diff in GitHub Desktop.

## Local Bridge

The bridge binds to:

```text
http://127.0.0.1:3847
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

## Export Rules

Publisher V0 exports PNG assets from `#export` Slot contents only. Shared assets generate one file. Themed assets generate `_light.png` and `_dark.png` files after switching the Portfolio Core theme mode and restoring the original mode.
