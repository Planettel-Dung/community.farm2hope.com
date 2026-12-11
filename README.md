# Next WP

A modern headless WordPress starter built with Next.js 16, React 19, and TypeScript.

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/next-wp?referralCode=AJtQpy&utm_medium=integration&utm_source=template&utm_campaign=generic)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2F9d8dev%2Fnext-wp&env=WORDPRESS_URL,WORDPRESS_HOSTNAME,WORDPRESS_WEBHOOK_SECRET&envDescription=Add%20WordPress%20URL%20with%20Rest%20API%20enabled%20(ie.%20https%3A%2F%2Fwp.example.com)%2C%20the%20hostname%20for%20Image%20rendering%20in%20Next%20JS%20(ie.%20wp.example.com)%2C%20and%20a%20secret%20key%20for%20secure%20revalidation&project-name=next-wp&repository-name=next-wp&demo-title=Next%20JS%20and%20WordPress%20Starter&demo-url=https%3A%2F%2Fwp.9d8.dev)

![Next WP Screenshot](https://github.com/user-attachments/assets/8b268c36-eb0d-459f-b9f1-b5f129bd29bc)

> **[Live Demo](https://wp.9d8.dev)** | **[Video Tutorial](https://www.youtube.com/watch?v=JZc1-BcOvYw)** | **[Headless Theme (761)](https://github.com/9d8dev/761)**
>
> Need a WooCommerce version? Try [next-woo](https://github.com/9d8dev/next-woo)

## Table of Contents

- [Quick Start](#quick-start)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Features](#features)
- [Project Structure](#project-structure)
- [Deployment](#deployment)
  - [Railway (Recommended)](#railway-recommended)
  - [Vercel](#vercel)
  - [Local Development](#local-development)
- [WordPress API Functions](#wordpress-api-functions)
- [Cache Revalidation](#cache-revalidation)
- [Customization](#customization)
- [Troubleshooting](#troubleshooting)
- [Testing](#testing)
- [Scripts](#scripts)
- [Contributing](#contributing)
- [License](#license)
- [Credits](#credits)

## Quick Start

```bash
# Clone the repository
git clone https://github.com/9d8dev/next-wp.git
cd next-wp

# Install dependencies
pnpm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your WordPress URL and credentials

# Start development server
pnpm dev
```

Your site is now running at `http://localhost:3000`.

## Prerequisites

- **Node.js** 22.13 or later
- **pnpm** 11 (pinned via the `packageManager` field — enable with `corepack enable`)
- **WordPress** site with REST API enabled (default in WordPress 4.7+)

## Environment Variables

Create a `.env.local` file in the root directory:

```bash
WORDPRESS_URL="https://member.farm2hope.com"       # Remote WordPress URL
WORDPRESS_HOSTNAME="member.farm2hope.com"          # Domain for image optimization
NEXT_PUBLIC_SITE_URL="https://community.farm2hope.com"
WORDPRESS_CONTACT_FORM_ID="123"                    # Contact Form 7 form ID
WORDPRESS_WEBHOOK_SECRET="your-secret-key-here"    # Secret for cache revalidation

# Optional override for the JWT Authentication for WP REST API token endpoint
WP_JWT_TOKEN_URL="https://your-wordpress-site.com/wp-json/jwt-auth/v1/token"
AUTH_SESSION_SECRET="a-random-secret-of-at-least-32-characters"
```

### Farm2Hope Headless Pages

The React routes `/projects`, `/plants`, `/sea-berry`, `/gardening`, and
`/contact-us` fetch published WordPress pages with matching slugs. Keep their
content in standard WordPress blocks and upload page images to the local
WordPress Media Library; these pages do not depend on Elementor. The Contact Us
form submits through the configured Contact Form 7 form ID.

For the local WordPress site, set `WORDPRESS_URL="http://localhost:83"` and
`WORDPRESS_HOSTNAME="localhost"`, then set `WORDPRESS_CONTACT_FORM_ID` to the
Farm2Hope Contact Form 7 form ID. Restart Next.js after changing these values.

### Deploy to Coolify

The repository includes a production multi-stage `Dockerfile`. In Coolify,
create an application from the Git repository, select **Dockerfile** as the
build pack, and expose container port `3000`. Add the domain
`https://community.farm2hope.com` to the application and enable Coolify's
automatic HTTPS. Point the domain's DNS `A` record to the VPS address.

For the production package, the WordPress backend is
`https://member.farm2hope.com`; the React frontend remains
`https://community.farm2hope.com`. Set these Docker build arguments so Next.js
can allow WordPress images and generate canonical metadata:

```text
WORDPRESS_URL=https://member.farm2hope.com
WORDPRESS_HOSTNAME=member.farm2hope.com
NEXT_PUBLIC_SITE_URL=https://community.farm2hope.com
```

Set these runtime environment variables in Coolify:

```text
WORDPRESS_URL=https://member.farm2hope.com
WORDPRESS_HOSTNAME=member.farm2hope.com
WORDPRESS_CONTACT_FORM_ID=<Farm2Hope Contact Form 7 ID on member.farm2hope.com>
AUTH_SESSION_SECRET=<random secret of at least 32 characters>
WP_OAUTH_REDIRECT_URI=https://community.farm2hope.com/api/auth/callback/miniorange
WP_OAUTH_CLIENT_ID=<OAuth client ID, if OAuth login is enabled>
WP_OAUTH_CLIENT_SECRET=<OAuth client secret, if OAuth login is enabled>
```

Store secrets in Coolify's environment/secret settings, never in Git or Docker
build arguments. `WORDPRESS_URL` must be reachable from the VPS; the local
development URL `http://localhost:83` cannot be used by a remote deployment.
The five headless pages, WooCommerce catalog, and Contact Form 7 form must exist
on `member.farm2hope.com`, with its production form ID configured above. The
container health check uses `/api/health`. After deployment, allow DNS to
propagate, then verify HTTPS, page rendering, login callbacks, and contact form
delivery.

### WordPress Login (JWT Authentication for WP REST API)

The `/bm-login` page posts the username and password to a Next.js server route.
That route authenticates against the WordPress JWT plugin's
`/wp-json/jwt-auth/v1/token` endpoint over HTTPS, then stores the returned JWT
and user identity inside the encrypted, `HttpOnly` Next.js session cookie. The
password and raw JWT are not returned to browser JavaScript or stored in
`localStorage`. The login form does not redirect to WordPress.

1. Install and activate **JWT Authentication for WP REST API** on WordPress.
   The standard login endpoint is `/wp-json/jwt-auth/v1/token`.
2. In `wp-config.php`, define a unique `JWT_AUTH_SECRET_KEY`. Follow the
   plugin's setup instructions to ensure the server passes the `Authorization`
   header through to WordPress for later authenticated REST API requests.
3. Set `WORDPRESS_URL` and `AUTH_SESSION_SECRET` in `.env.local` or the
   production secret manager. Generate the session key with
   `openssl rand -base64 48`. Set `WP_JWT_TOKEN_URL` only if the endpoint path
   differs from the plugin default.
4. Production Next.js must use HTTPS so login credentials are protected in
   transit. The Next.js server calls WordPress directly, so browser CORS
   configuration is not needed.

Next.js logout clears the local encrypted session. The free plugin does not
provide token revocation, so an already-issued WordPress JWT remains valid
until its configured expiration (seven days by default). The local session
expires after eight hours.

Authenticated users are sent to `/my-account`, which uses a WooCommerce-style
account dashboard and is linked from the desktop and mobile navigation.

#### Enable the WooCommerce Orders section

The repository includes a small WordPress plugin at
`wordpress/next-account-orders/next-account-orders.php` (v1.2.0). It registers
`GET /wp-json/next-account/v1/orders` and
`GET /wp-json/next-account/v1/orders/{order_id}`, authenticated through the JWT plugin.
Customers can retrieve only their own orders; users with the WooCommerce
`manage_woocommerce` capability can retrieve all store orders, including guest
orders. The endpoint never accepts a customer ID from the request. It returns
order numbers, status, date, totals, and item names/quantities. The detail
endpoint also returns discounts, taxes, and payment/shipping method labels;
neither endpoint exposes billing/shipping addresses.

1. Make sure WooCommerce and **JWT Authentication for WP REST API** are
   installed and active on the same WordPress site.
2. Download the corrected `wordpress/next-account-orders.zip` from this project
   (the archive uses standard ZIP `/` path separators required by WordPress),
   then in
   WordPress admin open **Plugins → Add New Plugin → Upload Plugin**, upload
   the ZIP, and choose **Install Now**. Alternatively, copy
   `wordpress/next-account-orders/next-account-orders.php` into
   `wp-content/plugins/next-account-orders/next-account-orders.php` on the host.
3. If an earlier version is installed, deactivate and delete that plugin first.
   Then activate **Next.js Account Orders API** from **Plugins → Installed Plugins**.
   No WooCommerce REST API keys or CORS settings are required. The endpoint is
   private and the Next.js server passes the user's JWT in the Authorization
   header. If an earlier version is already installed, replace its PHP file
   with the one from the ZIP, or delete/deactivate the old plugin before
   installing the updated ZIP. Authenticated WooCommerce managers (including
   standard WordPress administrators) can see all store orders; customers
   remain restricted to their own orders.
4. Ensure the JWT plugin's documented `JWT_AUTH_SECRET_KEY` is configured and
   that the web server forwards the `Authorization` header to PHP. On Apache,
   follow the JWT plugin's `.htaccess` instructions if the header is missing.
5. In Next.js, ensure `WORDPRESS_URL` points to that WordPress site and that
   the user signed in through the Next.js JWT login form (older OAuth sessions
   do not contain the JWT needed by this endpoint). Restart Next.js after
   changing environment variables.
6. Open `/my-account?tab=orders`. The list is fetched live without caching and
   paginated ten orders at a time. Choose **Xem chi tiết đơn hàng** on an order
   to see its line items and total breakdown. If the endpoint is not active,
   the page shows a setup message.

The free JWT plugin does not revoke tokens on Next.js logout. An issued JWT
remains usable until it expires. This orders endpoint restricts customers to
their own orders and permits users with `manage_woocommerce` to view all store
orders. Downloads, address changes, and profile updates require their own
customer-scoped endpoints and are not implemented by this orders plugin.

## Features

- **Type-safe WordPress API** - Full TypeScript support with comprehensive type definitions
- **Server-side pagination** - Efficient handling of large content libraries
- **Automatic cache revalidation** - WordPress plugin for instant updates
- **Dynamic routes** - Posts, pages, authors, categories, and tags
- **WooCommerce catalog** - Product listings and detail pages backed by the WooCommerce Store API
- **Search & filtering** - Real-time search with debouncing
- **Dynamic sitemap** - Auto-generated XML sitemap
- **OG image generation** - Dynamic social media cards
- **Dark mode** - Built-in theme switching
- **shadcn/ui components** - Beautiful, accessible UI components
- **Responsive design** - Mobile-first with Tailwind CSS v4

## Project Structure

```
next-wp/
├── __tests__/                # Vitest test suite
│   ├── api/                 # API route tests
│   └── lib/                 # Library tests
├── app/                      # Next.js App Router
│   ├── api/
│   │   ├── og/              # OG image generation
│   │   └── revalidate/      # Cache revalidation webhook
│   ├── pages/[slug]/        # Dynamic WordPress pages
│   ├── products/            # WooCommerce product listing and detail pages
│   ├── posts/
│   │   ├── [slug]/          # Individual post pages
│   │   ├── authors/         # Author archive
│   │   ├── categories/      # Category archive
│   │   └── tags/            # Tag archive
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Homepage
│   └── sitemap.ts           # Dynamic sitemap
├── components/
│   ├── posts/               # Post-related components
│   │   ├── post-card.tsx    # Post card component
│   │   ├── filter.tsx       # Filter controls
│   │   └── search-input.tsx # Search component
│   ├── layout/              # Shared site header, footer, and page frame
│   ├── nav/                 # Navigation components
│   ├── theme/               # Theme toggle
│   └── ui/                  # shadcn/ui components
├── lib/
│   ├── wordpress.ts         # WordPress API functions
│   └── wordpress.d.ts       # TypeScript definitions
├── plugin/                  # WordPress revalidation plugin
├── menu.config.ts           # Navigation configuration
├── site.config.ts           # Site metadata
└── vitest.config.ts         # Test configuration
```

## Deployment

### Railway (Recommended)

Railway deploys the complete stack with one click: MySQL + WordPress + Next.js.

![CleanShot 2025-11-26 at 23 39 02@2x](https://github.com/user-attachments/assets/388427e2-72c4-4caf-8bfd-d86c981b0bb2)

#### What's Included

The Railway template uses a custom WordPress Docker image (`ghcr.io/9d8dev/next-wp-wordpress`) with:

- **next-revalidate plugin** - Pre-installed and auto-activated for cache revalidation
- **nextjs-headless theme** - Redirects WordPress frontend to your Next.js site
- **WP-CLI** - Automated WordPress setup
- **MySQL 8.0** - Database with persistent volume
- **Next.js** - Your frontend application

```
┌─────────┐     ┌───────────┐     ┌─────────┐
│  MySQL  │────▶│ WordPress │◀────│ Next.js │
│   DB    │     │   (CMS)   │     │(Frontend)│
└─────────┘     └───────────┘     └─────────┘
```

#### Deployment

1. Click the **Deploy on Railway** button above
2. Wait for all 3 services to deploy (MySQL, WordPress, Next.js)
3. Note the WordPress and Next.js public URLs from the Railway dashboard

#### Post-Deployment Setup

**1. Complete WordPress Installation**

1. Visit your WordPress URL (e.g., `https://wordpress-xxx.up.railway.app`)
2. Complete the installation wizard:
   - Site Title
   - Admin Username
   - Admin Password
   - Admin Email
3. Click "Install WordPress"

**2. Configure the Revalidation Plugin**

The `next-revalidate` plugin is pre-installed and activated.

1. Go to WordPress Admin → **Settings** → **Next.js Revalidation**
2. Enter your **Next.js URL** (e.g., `https://next-wp-xxx.up.railway.app`)
3. Enter the **Webhook Secret**:
   - In Railway, go to your Next.js service → Variables
   - Copy the `WORDPRESS_WEBHOOK_SECRET` value
   - Paste it in the plugin settings
4. Click **Save**

**3. Test the Setup**

1. Create a test post in WordPress and publish it
2. Visit your Next.js site - the post should appear
3. Edit the post in WordPress
4. Refresh the Next.js site - changes should appear (revalidation working)

#### Customizing the Next.js Code

By default, the template deploys from the `9d8dev/next-wp` repository. To customize:

1. In Railway, click on the **Next.js service**
2. Go to **Settings** → **Source** → **Upstream Repo**
3. Click **"Eject"**
4. Select your GitHub account/organization
5. Click **"Eject service"**

![CleanShot 2025-11-27 at 00 01 29@2x](https://github.com/user-attachments/assets/9e89bcc6-fcb8-412b-9611-f2ee85081ccb)

Railway creates a copy of the repository in your GitHub. You can then:
- Clone the repo locally
- Make customizations (styling, components, pages)
- Push changes → Railway auto-deploys

### Vercel

1. Click the **Deploy with Vercel** button above
2. Fill in environment variables:
   - `WORDPRESS_URL` - Your existing WordPress site URL
   - `WORDPRESS_HOSTNAME` - WordPress domain (for images)
   - `WORDPRESS_WEBHOOK_SECRET` - Generate a secure random string
3. Deploy and wait for build to complete
4. Install the revalidation plugin on your WordPress site
5. Configure the plugin with your Vercel deployment URL

### Local Development

```bash
# Install dependencies
pnpm install

# Copy environment template
cp .env.example .env.local

# Configure your WordPress connection in .env.local
# Then start the dev server
pnpm dev
```

**Required:** Your WordPress site must have the REST API enabled (default since WP 4.7).

### Expose a production server on your network

Do not expose `pnpm dev` to the Internet. Build and start the standalone
production server instead:

```powershell
pnpm build
pnpm start
```

The production server listens on all network interfaces at TCP port `3000` by
default. To allow inbound traffic through Windows Defender Firewall, run
PowerShell as Administrator and add a rule for this computer's LAN address
(replace it if DHCP assigns a different address):

```powershell
New-NetFirewallRule -DisplayName "Farm2Hope Next.js TCP 3000" `
  -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 `
  -LocalAddress 192.168.1.13 -Profile Private,Public
```

Reserve that LAN address in the router's DHCP settings, then forward external
TCP port `3000` to `192.168.1.13:3000`. On the local network, open
`http://192.168.1.13:3000`; from outside, open `http://<public-ip>:3000`.
Test the public address from a mobile device with Wi-Fi turned off. If it does
not connect, check that the router's WAN address is a public address and that
the ISP does not use CGNAT.

**Security:** plain HTTP does not protect login credentials in transit. Do not
use the exposed IP for real sign-ins or sensitive data; put the server behind
an HTTPS reverse proxy/domain before using authentication.

### Use HTTPS locally on Windows

For local sign-in testing, create and trust a localhost certificate for the
current Windows user:

```powershell
.\scripts\setup-local-https.ps1
```

In separate terminals, start the production app and the loopback-only HTTPS
proxy:

```powershell
pnpm start
pnpm start:local-https
```

Open `https://localhost:3443`. The setup script stores the certificate under
`%LOCALAPPDATA%\Farm2Hope\local-https` and its password in the ignored
`.env.local-https`; the HTTPS proxy listens only on `127.0.0.1`. To use OAuth
locally, also update the provider's registered callback URL and
`WP_OAUTH_REDIRECT_URI` to
`https://localhost:3443/api/auth/callback/miniorange`.

## WordPress API Functions

All WordPress interactions are centralized in `lib/wordpress.ts`:

### Posts
```typescript
getRecentPosts(filters?)                    // Recent posts (max 100)
getPostsPaginated(page, perPage, filters?)  // Paginated posts with headers
getPostBySlug(slug)                         // Single post by slug (with _embed)
getPostById(id)                             // Single post by ID
getAllPostSlugs()                            // All slugs (for static generation)
getAllPostsForSitemap()                      // All slugs + modified dates
```

### Taxonomies
```typescript
getAllCategories()                           // All categories
getCategoryById(id)                         // Category by ID
getCategoryBySlug(slug)                     // Category by slug
getAllTags()                                // All tags
getTagById(id)                              // Tag by ID
getTagBySlug(slug)                          // Tag by slug
getPostsByCategory(id)                      // Posts in category
getPostsByTag(id)                           // Posts with tag
getTagsByPost(postId)                       // Tags on a post
```

### Authors & Pages
```typescript
getAllAuthors()                              // All authors
getAuthorById(id)                           // Author by ID
getAuthorBySlug(slug)                       // Author by slug
getPostsByAuthor(id)                        // Posts by author
getAllPages()                               // All pages
getPageById(id)                             // Page by ID
getPageBySlug(slug)                         // Page by slug
```

### Paginated Queries
```typescript
getPostsByCategoryPaginated(categoryId, page, perPage)
getPostsByTagPaginated(tagId, page, perPage)
getPostsByAuthorPaginated(authorId, page, perPage)
```

### Search
```typescript
searchCategories(query)                     // Search categories
searchTags(query)                           // Search tags
searchAuthors(query)                        // Search authors
```

### Example Usage
```typescript
import { getPostsPaginated } from "@/lib/wordpress";

const { data: posts, headers } = await getPostsPaginated(1, 9, {
  category: "news",
  search: "nextjs"
});

console.log(`Found ${headers.total} posts across ${headers.totalPages} pages`);
```

## Cache Revalidation

The starter uses Next.js cache tags for efficient revalidation:

1. **Install the plugin** - Download [next-revalidate.zip](https://github.com/9d8dev/next-wp/releases/latest/download/next-revalidate.zip) and upload to WordPress
2. **Configure** - Go to Settings > Next.js Revalidation
3. **Set URL** - Enter your Next.js site URL
4. **Set secret** - Use the same `WORDPRESS_WEBHOOK_SECRET` value

When content changes in WordPress, only affected pages are revalidated.

> **Note:** If using the Railway template, the plugin is pre-installed automatically.

The shared navigation and footer use the site configuration in `menu.config.ts`
and `site.config.ts`. WordPress content is still fetched and revalidated
independently. For webhooks to reach Next.js, the Next.js site must be publicly
accessible; a WordPress server cannot call a development server running only on
`localhost`.

## Customization

### Site Configuration

Edit `site.config.ts` for site metadata:

```typescript
export const siteConfig = {
  site_name: "Your Site",
  site_domain: "https://yourdomain.com",
  site_description: "Your site description",
  site_logo: "https://yourdomain.com/path/to/logo.png",
};
```

### Navigation

Edit `menu.config.ts` for navigation links:

```typescript
export const mainMenu = {
  home: "/",
  blog: "/posts",
  // Add more links...
};

export const contentMenu = {
  pages: "/pages",
};
```

### Shared Page Layout

Use `SitePageLayout` from `components/layout/site-page-layout.tsx` for new
routes. It provides the same responsive content width, page heading, and
vertical spacing across standard pages. The homepage uses `variant="home"` for
full-width sections while retaining the shared site header and footer.

```tsx
<SitePageLayout title="About Farm2Hope">
  <article className="site-page__article">{/* page content */}</article>
</SitePageLayout>
```

### Theming

This project uses shadcn/ui with Tailwind CSS. Customize colors in your CSS or update the shadcn theme.

## Troubleshooting

### REST API not accessible
- Ensure your WordPress site is publicly accessible
- Check that permalinks are set (Settings > Permalinks)
- Verify REST API at `your-site.com/wp-json/wp/v2/posts`

### Images not loading
- Add your WordPress domain to `WORDPRESS_HOSTNAME`
- Check `next.config.ts` has the correct `remotePatterns`

### Revalidation not working
- Verify `WORDPRESS_WEBHOOK_SECRET` matches in both WordPress and Next.js
- Check the plugin is activated in WordPress
- Test the webhook endpoint at `/api/revalidate`

### CORS errors
- Install a CORS plugin on WordPress, or
- Configure your server to allow requests from your Next.js domain

## Testing

The project uses [Vitest](https://vitest.dev/) for unit testing.

```bash
pnpm test          # Run all tests
pnpm test:watch    # Run in watch mode
```

Tests cover the core modules:

| Module | What's tested |
|---|---|
| `lib/utils` | `cn()` class merging with Tailwind deduplication |
| `lib/metadata` | `stripHtml`, `truncateHtml`, OG/Twitter metadata generation |
| `lib/wordpress` | API fetch layer, pagination, error handling, graceful fallbacks |
| `api/revalidate` | Webhook secret validation, content type routing, cache revalidation |

## Scripts

```bash
pnpm dev       # Start development server
pnpm build     # Build for production
pnpm start     # Start production server
pnpm lint      # Run ESLint
pnpm test      # Run tests
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Credits

Built with [Next.js](https://nextjs.org/), [Tailwind CSS](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/), and [brijr/craft](https://craft-ds.com).

Created by [Bridger Tower](https://twitter.com/bridgertower) and [Cameron Youngblood](https://twitter.com/youngbloodcyb) at [9d8](https://9d8.dev).
