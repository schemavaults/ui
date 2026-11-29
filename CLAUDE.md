# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is `@schemavaults/ui`, a React component library package for SchemaVaults frontend applications. It provides reusable UI components built on Radix UI primitives with TailwindCSS styling.

## Commands

**Important:** Always run `bun install` first before running any of the commands below. Dependencies may not be installed in a fresh environment, and typecheck/lint/build will fail without them.

```bash
# Install dependencies (run this first)
bun install

# Build the package (compiles TypeScript and resolves path aliases)
bun run build

# Run Storybook dev server on port 6006
bun run storybook

# Build Storybook for production
bun run build:storybook

# Type check without emitting
bun run typecheck

# Type check (including .stories.tsx files) without emitting
bun run typecheck:storybook

# Lint source files
bun run lint

# Run the framework-free unit tests (`*.test.ts`, e.g. the histogram binning)
bun run test:unit

# Run Storybook interaction + smoke tests against a running dev server on :6006
# (start `bun run storybook` first, then in another shell:)
bun run test-storybook

# CI-style: build Storybook, serve the static output, then run the test runner.
# Requires the Playwright Chromium browser: `bunx playwright install chromium`
bun run build:storybook && bun run test-storybook:ci
```

> **Storybook tests** are powered by `@storybook/test-runner` (Playwright). They
> run every story's `play()` interaction tests plus a render smoke test for all
> other stories. CI runs them via the `Storybook Tests` job in
> `.github/workflows/pull_request_checks.yml`.
>
> `.storybook/test-runner.ts` configures the runner. A story that needs the
> `prefers-reduced-motion` media query to be on sets
> `parameters: { emulateReducedMotion: true }`; nothing inside the browser can
> set that media feature, so Playwright emulates it per story.
>
> A story that must be tested at a particular page width (e.g. to exercise a
> `max-md:` class) pins one of Storybook's viewport presets through its
> globals: `globals: { viewport: { value: "mobile1", isRotated: false } }`.
> The runner sizes the page to that preset and resets every other story to
> 1280×720.

## Architecture

### Package Structure

- **`src/index.ts`** - Main entry point exporting all public APIs
- **`src/components/ui/`** - Core UI components (button, dialog, form, table, etc.)
- **`src/components/layout/`** - Layout components (DashboardLayout, PageColumnContainer, ThemedPageContainer)
- **`src/components/navigation/`** - Navigation components
- **`src/components/error/`** - Error page components
- **`src/components/hooks/`** - Custom hooks (useToast, useMobile)
- **`src/components/hoc/`** - Higher-order components
- **`src/providers/`** - React context providers (BrightnessThemeProvider, LazyFramerMotionProvider)
- **`src/lib/utils.ts`** - The `cn()` utility combining clsx and tailwind-merge
- **`src/a2ui/`** - The separate `@schemavaults/ui/a2ui` entry point for agent-generated UI (see "A2UI entry point" below). Not exported from `src/index.ts`

### Component Pattern

Components follow the shadcn/ui pattern with modifications:

1. Each component lives in its own folder under `src/components/ui/<component-name>/`
2. Main component file is kebab-case (e.g., `button.tsx`)
3. `index.ts` re-exports the component and types
4. Story files use PascalCase (e.g., `Button.stories.ts`)
5. Variant definitions use `class-variance-authority` (cva)

Example structure:
```
src/components/ui/button/
├── button.tsx       # Component implementation
├── index.ts         # Re-exports
└── Button.stories.ts
```

### Storybook Story Groups

A story's `title` is `"<Group>/<Component Name>"`. The group decides where the
story lands in the Storybook sidebar — **do not** use the old catch-all
`Components/` or `Layouts/` prefixes. Pick the group that matches what the
component is *for*:

| Group | What belongs in it |
| --- | --- |
| `Actions` | Buttons and action triggers (Button, SplitButton, CopyButton, Toolbar) |
| `Forms` | Inputs, form controls, and file pickers (Input, Select, Checkbox, Dropzone) |
| `Date & Time` | Calendars, date/time pickers, Countdown |
| `Data Display` | Rendering records and content (Table, Timeline, Card, Badge, Avatar) |
| `Charts & Graphs` | Data visualization and value indicators (LineChart, PieChart, Gauge, ProgressBar, StatCard) |
| `Navigation` | Moving around an app (Breadcrumb, Tabs, Pagination, Stepper) |
| `Overlays` | Anything portalled above the page (Dialog, Popover, Tooltip, Sheet) |
| `Feedback` | Status and messaging (Alert, Toast, EmptyState, Skeleton, Spinner) |
| `Developer Tools` | Code/API surfaces (CodeBlock, JsonViewer, DiffViewer, SecretReveal) |
| `AI & Chat` | AI-facing surfaces (AgentChatMessages, PromptInput, AgentSessions) |
| `Media & Frames` | Images and device/browser chrome (BrowserFrame, Carousel, AspectRatio) |
| `Layout` | Page structure and content containers (DashboardLayout, Accordion, Separator) |
| `Motion & Effects` | Animation and decorative effects (Marquee, TypewriterEffect, BackgroundBlur) |
| `Theme` | Theming reference and brand surfaces (Colors, ThemeSelector, Wordmark) |

Sidebar ordering is pinned by the `options.storySort.order` list in
`.storybook/preview.ts`; add new groups there too, or they sort to the bottom
under the `"*"` bucket. That list must stay an inline array literal — Storybook
statically parses it while building the story index, so hoisting it into a
named constant breaks `build:storybook`.

Storybook derives a story's URL from its title, so **renaming a group breaks
every deep link to it**. Stories cross-link each other in their docs
descriptions with `?path=/docs/<sanitized-title>--docs` (e.g.
`?path=/docs/charts-graphs-progressbar--docs`). When a title changes, grep for
the old id and update every link.

### Key Conventions

- Components use `"use client"` directive for client-side rendering
- Use `cn()` from `@/lib/utils` for merging Tailwind classes
- Path aliases defined in tsconfig: `@/*` → `./src/*`, `@/components/*`, `@/lib/*`, `@/hooks/*`
- Explicit return types on all functions (e.g., `function Button(): ReactElement`)
- Exports include both values and types: `export * from` and `export type * from`

### Dependencies

- **@schemavaults/theme** - Required peer for `globals.css` and TailwindCSS config factory
- **Radix UI** - Primitive components (@radix-ui/react-*)
- **framer-motion** - Animations (re-exported via `src/framer-motion.ts`)
- **react-hook-form** - Form state management
- **@tanstack/react-table** - Data table functionality
- **class-variance-authority** - Component variant definitions
- **@a2ui/web_core**, **@a2ui/react** - Optional peers, used only by the `@schemavaults/ui/a2ui` entry point

### A2UI entry point (`src/a2ui/`)

`@schemavaults/ui/a2ui` renders agent-generated UI sent over Google's
[A2UI](https://a2ui.org) protocol (v1.0 only) with SchemaVaults components. It
builds on the official `@a2ui/web_core` and `@a2ui/react` packages. They are
*optional* peer dependencies (`peerDependenciesMeta`), so apps that never
import `@schemavaults/ui/a2ui` don't install them. They're pinned to exact
versions like the React peers; bump the devDependency and the peer together.

That only works while imports go one way. The "A2UI import boundary" block in
`eslint.config.cjs` enforces it:

- Only code in `src/a2ui/` may import `@a2ui/*`.
- `src/a2ui/` may import the rest of the package, but nothing outside it may
  import `src/a2ui/`. Never re-export it from `src/index.ts`.

The entry point is published through the `./a2ui` and `./a2ui/*` entries of
the `exports` map in `package.json`.

A2UI needs zod 3 (`@a2ui/web_core` depends on `zod@^3.25.76`). The
`zod@3.25.76` devDependency keeps the root `zod` on that version, which is
also the one `Form.stories.tsx` uses. Don't move it to zod 4 while
`@a2ui/web_core` is on zod 3.

### Build Configuration

- Uses `tsconfig.pkg.json` for package builds (excludes stories)
- `tsc-alias` resolves path aliases post-compilation
- Output goes to `dist/` directory
- Stories are excluded from the package build but included in Storybook

### Git Commit Format

Use the format `${semver} - ${commit_description}`. E.g. 0.12.15 - Added a new Storybook.js story for the Form component. If you are commiting a new version, ensure that the 'version' field of package.json has been bumped appropriately.
