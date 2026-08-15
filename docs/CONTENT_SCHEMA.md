# Content Schema

The initial `projects` collection is intentionally small.

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string | Project title. |
| `company` | string | Client, studio, or organization label. |
| `summary` | string | Short page/index summary. |
| `year` | string | Flexible year or range. |
| `role` | string | Primary role. |
| `disciplines` | string[] | Short discipline labels. |
| `featured` | boolean | Enables homepage/index featuring. |
| `featuredOrder` | number, optional | Manual featured ordering. |
| `theme` | `light` or `dark` | Page theme token mode. |
| `accent` | string, optional | Future per-project accent hint. |

MDX body content may import and render the generic CMS components from `src/components/cms`.
