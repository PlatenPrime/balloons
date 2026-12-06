# Design system (`@balloons/ui`)

Phase **6** laid the shared kit. Phase **9.5** is the visual rebuild.

HeroUI v3 (`@heroui/react` + `@heroui/styles`) stays. The license is Apache-2.0 and the component set is the public one (button, input, select, listbox, table chrome, calendar, drawer, alert dialog, toast, breadcrumbs, chip, skeleton). Pages import `@balloons/ui` only. The kit wraps HeroUI so call sites keep a small API: `TextSelect` still takes `<option>` children and a change event, and renders a HeroUI select. There is no native `<select>` in product UI.

## Stack

- React 19, Tailwind v4, HeroUI v3
- Fonts: **Geist Variable** and **Geist Mono Variable**, self-hosted via `@fontsource-variable/*` and imported from `packages/ui/src/styles.css`
- Icons in the shell: `@gravity-ui/icons`

## Theme

Dark is the source of truth and the boot default when `localStorage` key `balloons.ui.theme` is empty.

- Field: `oklch(0.13 0.02 280)`
- Brand accent: cyan `oklch(0.82 0.14 205)` (buttons, focus, links)
- Data spectrum `--chart-1` … `--chart-7`: magenta, yellow, violet, amber, red, blue, teal (amber is chart-only, not brand)
- Glow on the active nav mark (per-item or brand), focus, and each chart stroke in its own series color

Light uses the same hues, darkened for contrast, with no glow. Tokens override HeroUI's own `--background`, `--foreground`, `--surface`, `--overlay`, `--border`, `--field-background`, `--field-border`, and `--accent`, so drawers and fields follow the palette.

`applyTheme` / `resolveInitialTheme` / `toggleTheme` live in `packages/ui/src/theme/theme.ts`. Both apps call `applyTheme(resolveInitialTheme())` before render and wrap the tree in `UiProvider`. That provider renders the page and mounts `Toast.Provider` beside it: the provider is the toast region, and its children are the toast template, not the application.

Both `index.css` files declare `@source '../../../packages/ui/src'` so utilities that exist only in the kit (the shell, drawers, charts) are generated.

## Surfaces

Panels are solid: `.bb-panel`. `.bb-glass` and `.bb-glass-solid` are aliases of that panel so older markup does not paint a blur. Content in `AppShell` is full width. Login stays a narrow card.

## Shell

`AppShell` takes `productLabel`, `navItems` (`to`, `label`, optional `group`, optional `end`, optional `accent` CSS color), `onLogout`, and an optional `footerItem` (slices uses it for Status, so Health is not a primary group). Active nav uses `accent` when set, otherwise brand `--accent`. The brand mark is a cyan → magenta → yellow gradient.

- Sidebar groups, icons, collapse to icons (`balloons.ui.sidebar`)
- Top bar: HeroUI breadcrumbs (from `PageHeader` `crumbs`, otherwise the active nav group), theme, log out
- Mobile: the same groups in a HeroUI drawer
- `Metric` accepts optional `accent` for the left bar (defaults to brand `--accent`)

## Public API

| Export                                                              | Role                                                                                   |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `Button`                                                            | HeroUI button. `variant`: `primary` / `secondary` / `danger`. `onClick` maps to press. |
| `Field`, `TextInput`, `PasswordInput`, `TextSelect`, `TextTextarea` | Label plus HeroUI input (password has eye toggle), select, textarea                    |
| `MultiSelect`, `joinMultiValue`, `splitMultiValue`                  | Multiple HeroUI select and the comma wire helpers                                      |
| `DateRangeField`, `Segmented`                                       | Calendar range (ISO dates) and preset buttons                                          |
| `Badge`, `Banner`                                                   | Chip status and form-error strip                                                       |
| `Metric`, `MetricStrip`                                             | Summary figures; optional `Metric` `accent`                                            |
| `Tabs`, `TabPanel`                                                  | HeroUI tabs with the kit's `items` / `value` / `onChange`                              |
| `TableShell`, `Th`, `Td`                                            | Sticky header, row hover, optional `numeric`                                           |
| `VirtualizedTable`                                                  | Windowed rows (`@tanstack/react-virtual`) for large lists                              |
| `PageHeader`, `QueryState`, `FilterBar`                             | Page title, empty/error block, toolbar                                                 |
| `Dialog`, `ConfirmButton`, `FormDrawer`                             | Modal, destructive confirm, create/edit drawer                                         |
| `Skeleton`, `ChartSkeleton`, `TableSkeleton`                        | HeroUI skeleton                                                                        |
| `UiProvider`, `toast`                                               | Toast portal and imperative toast                                                      |
| `AppShell`                                                          | Shared chrome                                                                          |
| `SeriesChart`, `PieChartCard`                                       | Recharts. `SeriesChart` `variant` is `line` or `area`                                  |
| `ThemeToggle` and theme helpers                                     | Light / dark                                                                           |

`QueryState` empty and error states are a title, one sentence, and an optional Retry. Variants `text` | `skeleton` | `chart` | `table` still pick the loading placeholder.

## Tests

Vitest + happy-dom under `packages/ui/src/**/*.test.ts(x)`: theme default dark, palette tokens, button press, shell groups, tabs, query retry, chart empty state.
