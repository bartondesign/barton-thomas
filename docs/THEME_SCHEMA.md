# Theme Schema

The theme mirrors the Portfolio Core token architecture.

```text
Primitives
-> Theme / Layout / Motion / Shape / Type
-> components
```

Primitive variables define raw neutral colors, the 11-step accent scale, spacing, radii, durations, and typography values.

Theme variables expose semantic roles:

- `background/page`, `background/surface`, `background/elevated`
- `text/primary`, `text/secondary`, `text/muted`, `text/inverse`
- `border/subtle`, `border/default`, `border/strong`
- `accent/default`, `accent/subtle`, `accent/contrast`
- `focus/ring`

`--accent-default` resolves to `--color-accent-500` in both Light and Dark modes. `--color-accent-500` is `#E34234`.
