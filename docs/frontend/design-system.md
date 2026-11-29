# Design system (`@balloons/ui`)

Phase **6**. Shared kit for `web-slices` and `web-analytics`.

## Stack

- HeroUI v3 (`@heroui/react` + `@heroui/styles`) on React 19 + Tailwind v4
- Package: `packages/ui` → import `@balloons/ui` and `@balloons/ui/styles.css`
- Fonts: **IBM Plex Sans** (UI) + **IBM Plex Mono** (codes / dense numbers) — loaded via `<link>` in each app `index.html`
- Brand accent: **sky/cyan** (not warehouse purple)

## Theme

- Light / dark via `data-theme` + `.light` / `.dark` on `<html>`
- Persist key: `balloons.ui.theme` (`localStorage`)
- Boot: `applyTheme(resolveInitialTheme())` in each app `main.tsx`
- Toggle: `ThemeToggle` in `AppShell`

## Glass + color roles

- Surfaces: `.bb-glass` / `.bb-glass-solid` (soft blur, thin border)
- Semantic tokens: `--accent`, `--success`, `--warning`, `--danger`, `--info`, `--chart-1…7`
- Dark: saturated accents on dark glass («soft neon», no bloom filters)
- Light: same roles, higher contrast on primary CTA
- Rule: one primary CTA per page; status colors only for status — no color vinaigrette

## Public API

| Export                                                       | Role                              |
| ------------------------------------------------------------ | --------------------------------- |
| `Button`, `Field`, `TextInput`, `TextSelect`, `TextTextarea` | Forms / actions                   |
| `Badge`, `Banner`                                            | Status / feedback                 |
| `MetricStrip`, `Metric`                                      | Summary metrics row               |
| `Tabs`, `TabPanel`                                           | Controlled tab list               |
| `MultiSelect`, `joinMultiValue`, `splitMultiValue`           | Multi-value select + wire helpers |
| `Skeleton`, `ChartSkeleton`, `TableSkeleton`                 | Loading placeholders              |
| `TableShell`, `Th`, `Td`                                     | Tables                            |
| `PageHeader`, `QueryState`, `FilterBar`, `Dialog`            | Page chrome                       |
| `AppShell`                                                   | Sidebar (md+) / Drawer (mobile)   |
| `SeriesChart`, `PieChartCard`                                | Recharts wrappers                 |
| `ThemeToggle`, `applyTheme`, `resolveInitialTheme`, …        | Theme helpers                     |

`QueryState` supports `variant` (`text` \| `skeleton` \| `chart` \| `table`) and optional `onRetry`.

### `AppShell` props

```ts
{
  productLabel: string;
  navItems: { to: string; label: string; end?: boolean }[];
  onLogout: () => void;
  children?: ReactNode; // default <Outlet />
}
```

Apps keep auth + nav lists; chrome lives in `@balloons/ui`.

## App wiring

```css
@import 'tailwindcss';
@import '@balloons/ui/styles.css';
```

```ts
import { Button, PageHeader, AppShell } from '@balloons/ui';
```

Local `components/ui/*` duplicates are removed. `JobStatusBadge` stays app-local (different status maps: `completed` vs `ready`).

## Tests

Vitest + happy-dom under `packages/ui/src/**/*.test.tsx` (theme, Button/Banner, AppShell, chart empty state).
