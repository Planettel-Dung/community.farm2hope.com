# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build Commands
- `pnpm dev` - Start development server with turbo mode
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm test` - Run all tests (Vitest)
- `pnpm test:watch` - Run tests in watch mode
- `pnpm vitest run __tests__/lib/utils.test.ts` - Run a single test file
- `pnpm vitest run -t "test name"` - Run a specific test by name

## Architecture Overview

Headless WordPress starter using Next.js 16 App Router with TypeScript.

### WordPress Custom Code Plugin
- This React/Next.js repository is the primary project for day-to-day work. The related WordPress site is at `http://localhost:83/`, rooted at `D:\Singapore\farm2hope`; its custom PHP code is primarily in `D:\Singapore\farm2hope\wp-content\plugins\custom-code`. The WordPress site is a separate project from this repository and its `wordpress/` directory.
- Plugin entry point: `wp-content/plugins/custom-code/custom-code.php` (plugin header: “Custom Code for Wordpress”). It creates the `esim_companies` and `region_countries` tables on activation, starts `CustomCode`, loads the Product of Origin module, and defines site shortcodes such as `restricted_page`, `limit_access`, `esim_search`, and registration/report shortcodes.
- `includes/class-custom-code.php` is the hook registry/bootstrap. It loads `includes/esim_api.php`, `includes/esim_sources.php`, `admin/class-custom-code-admin.php`, and `public/class-custom-code-public.php`, then registers WordPress, WooCommerce, Ultimate Member, and AJAX hooks.
- Main feature locations: `admin/class-custom-code-admin.php` for WP admin/user/product operations; `public/class-custom-code-public.php` for front-end WooCommerce account endpoints, eSIM, reports, checkout, and Ultimate Member behavior; `includes/esim_api.php` and `includes/esim_sources.php` for the Tuge eSIM integration; `includes/class-product-of-origin.php` and `includes/helper-functions.php` for Product of Origin.
- The plugin also contains `admin/class-custom-code-public.php` and a root-level `helper-functions.php`. The observed bootstrap loads the `public/` implementation, not the similarly named `admin/` file; the root helper file was not referenced by the plugin's own PHP includes. Verify references before editing these similarly named/legacy files.
- Default to implementing requests in this repository's React/Next.js frontend (`app/`, `components/`, and `lib/`). Inspect or change the WordPress plugin under `D:\Singapore\farm2hope` when the request specifically concerns WordPress-side custom behavior, API data, or integration.
- Deployment target: Coolify at `http://ovh03.planhosts.net:8000/login`. The public React frontend is `https://community.farm2hope.com`; the remote WordPress backend to use when packaging/deploying is `https://member.farm2hope.com` (`WORDPRESS_HOSTNAME=member.farm2hope.com`). Keep these roles separate: do not use the frontend domain as `WORDPRESS_URL`. The local WordPress URL is `http://localhost:83` and is not reachable from a remote VPS. Production WordPress must have the five headless pages, WooCommerce catalog, and Contact Form 7 form published on the member domain. Do not store deployment, WordPress, GitHub, OAuth, or email credentials in repository files or persistent notes; configure them through the relevant provider's secret manager.

### Data Layer (`lib/wordpress.ts`)
- All WordPress REST API interactions centralized here
- Type definitions in `lib/wordpress.d.ts` (Post, Page, Category, Tag, Author, FeaturedMedia)
- Two fetch patterns: `wordpressFetch` (throws on error) vs `wordpressFetchGraceful` (returns fallback)
- `WordPressAPIError` class for consistent error handling
- Cache tags for granular revalidation: `['wordpress', 'posts', 'post-{id}', 'posts-page-{n}']`
- Pagination via `getPostsPaginated()` returns `{ data, headers: { total, totalPages } }`
- Default cache: 1 hour (`revalidate: 3600`)
- Graceful degradation: builds succeed even when WordPress is unavailable

### Routing
- Dynamic: `/posts/[slug]`, `/pages/[slug]`
- Archives: `/posts`, `/posts/authors`, `/posts/categories`, `/posts/tags`
- API: `/api/revalidate` (webhook), `/api/og` (OG images)

### Data Fetching Patterns
- Server Components with parallel `Promise.all()` calls
- `generateStaticParams()` uses `getAllPostSlugs()` for static generation
- URL-based state for search/filters via `searchParams`
- Debounced search (300ms) in `SearchInput` component
- Next.js 15+ async params pattern: `params: Promise<{ slug: string }>`

### Revalidation Flow
1. WordPress plugin sends webhook to `/api/revalidate`
2. Validates `x-webhook-secret` header against `WORDPRESS_WEBHOOK_SECRET`
3. Calls `revalidateTag()` for specific content types (posts, categories, tags, authors)
4. Also calls `revalidatePath("/", "layout")` for full site refresh

### Configuration Files
- `site.config.ts` - Site metadata (domain, name, description)
- `menu.config.ts` - Navigation menu structure (`mainMenu`, `contentMenu`)
- `next.config.ts` - Image remotePatterns, /admin redirect to WordPress, standalone output

### Layout Components (`components/craft.tsx`)
Local copy of craft-ds (v0.3.2) providing layout primitives:
- `Section` - Page sections with vertical padding
- `Container` - Max-width container with horizontal padding
- `Article` - Prose container for WordPress content (max-width prose)
- `Prose` - Typography styles for rich content
- `Box` - Flex/grid layout with responsive props

### Utility Functions
- `lib/utils.ts` - `cn()` function for merging Tailwind classes (clsx + tailwind-merge)
- `lib/metadata.ts` - `generateContentMetadata()` for SEO metadata, `stripHtml()` for excerpt cleaning

### Testing (`__tests__/`)
- Vitest with `@` path alias matching `tsconfig.json`
- Tests mirror source structure: `__tests__/lib/utils.test.ts` tests `lib/utils.ts`
- Tests cover: `lib/utils`, `lib/metadata`, `lib/wordpress`, `api/revalidate`
- WordPress API tests mock `global.fetch` to avoid external calls

## Code Style

### Website Language
- All user-facing content across the React site must be displayed in English, including navigation, account pages, forms, validation and error messages, accessibility labels, dates, and currency formatting. Use English (`en-US`) for locale-sensitive formatting.
- WordPress content rendered by the frontend must also be English. Prefer correcting or translating content at its source when appropriate; otherwise translate it before rendering. Do not leave Vietnamese UI strings or Vietnamese WordPress copy visible on the site.
- Preserve proper names, brand names, and product names when they are not intended to be translated.

### TypeScript
- Strict typing with interfaces from `lib/wordpress.d.ts`
- Async params: `params: Promise<{ slug: string }>` (Next.js 15+ pattern)

### Naming
- Components: PascalCase (`PostCard.tsx`)
- Functions/variables: camelCase
- Types/interfaces: PascalCase

### File Structure
- Pages: `/app/**/*.tsx`
- UI components: `/components/ui/*.tsx` (shadcn/ui)
- Feature components: `/components/posts/*.tsx`, `/components/theme/*.tsx`
- WordPress functions must include cache tags

## Environment Variables
```
WORDPRESS_URL="https://member.farm2hope.com" # Remote WordPress URL for packaging
WORDPRESS_HOSTNAME="member.farm2hope.com"    # For Next.js image optimization
WORDPRESS_WEBHOOK_SECRET="secret-key"     # Webhook validation
```

## Key Dependencies
- Next.js 16 with React 19
- Tailwind CSS v4 with `@tailwindcss/postcss`
- shadcn/ui components (Radix primitives)
- craft-ds for layout (`Section`, `Container`, `Article`, `Prose`)

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
