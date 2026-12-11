import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock fetch globally before importing the module
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

function mockResponse(
  body: unknown,
  options: { ok?: boolean; status?: number; statusText?: string; headers?: Record<string, string> } = {}
) {
  const { ok = true, status = 200, statusText = "OK", headers = {} } = options;
  return {
    ok,
    status,
    statusText,
    json: () => Promise.resolve(body),
    text: () =>
      Promise.resolve(typeof body === "string" ? body : JSON.stringify(body)),
    headers: {
      get: (name: string) => headers[name] ?? null,
    },
  };
}

describe("WordPress API", () => {
  beforeEach(() => {
    vi.stubEnv("WORDPRESS_URL", "https://example.com");
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // We need to dynamically import the module for each test group
  // to pick up environment variable changes

  describe("getPostBySlug", () => {
    it("passes _embed=true and returns the first post", async () => {
      const post = { id: 1, slug: "hello", title: { rendered: "Hello" } };
      mockFetch.mockResolvedValueOnce(mockResponse([post]));

      const { getPostBySlug } = await import("@/lib/wordpress");
      const result = await getPostBySlug("hello");

      expect(result).toEqual(post);
      const fetchUrl = mockFetch.mock.calls[0][0] as string;
      expect(fetchUrl).toContain("slug=hello");
      expect(fetchUrl).toContain("_embed=true");
    });

    it("returns undefined when no post matches", async () => {
      mockFetch.mockResolvedValueOnce(mockResponse([]));

      const { getPostBySlug } = await import("@/lib/wordpress");
      const result = await getPostBySlug("nonexistent");

      expect(result).toBeUndefined();
    });
  });

  describe("getPostsPaginated", () => {
    it("builds query with filter params", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse([], {
          headers: { "X-WP-Total": "0", "X-WP-TotalPages": "0" },
        })
      );

      const { getPostsPaginated } = await import("@/lib/wordpress");
      await getPostsPaginated(1, 9, {
        author: "5",
        category: "3",
        tag: "7",
        search: "hello",
      });

      const fetchUrl = mockFetch.mock.calls[0][0] as string;
      expect(fetchUrl).toContain("author=5");
      expect(fetchUrl).toContain("categories=3");
      expect(fetchUrl).toContain("tags=7");
      expect(fetchUrl).toContain("search=hello");
      expect(fetchUrl).toContain("per_page=9");
      expect(fetchUrl).toContain("page=1");
    });

    it("returns data with pagination headers", async () => {
      const posts = [{ id: 1 }, { id: 2 }];
      mockFetch.mockResolvedValueOnce(
        mockResponse(posts, {
          headers: { "X-WP-Total": "20", "X-WP-TotalPages": "3" },
        })
      );

      const { getPostsPaginated } = await import("@/lib/wordpress");
      const result = await getPostsPaginated(1, 9);

      expect(result.data).toEqual(posts);
      expect(result.headers.total).toBe(20);
      expect(result.headers.totalPages).toBe(3);
    });

    it("returns empty response on fetch failure", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      const { getPostsPaginated } = await import("@/lib/wordpress");
      const result = await getPostsPaginated(1, 9);

      expect(result.data).toEqual([]);
      expect(result.headers.total).toBe(0);
    });
  });

  describe("getAllPostSlugs", () => {
    it("paginates through all pages", async () => {
      // Page 1
      mockFetch.mockResolvedValueOnce(
        mockResponse([{ slug: "post-1" }, { slug: "post-2" }], {
          headers: { "X-WP-Total": "3", "X-WP-TotalPages": "2" },
        })
      );
      // Page 2
      mockFetch.mockResolvedValueOnce(
        mockResponse([{ slug: "post-3" }], {
          headers: { "X-WP-Total": "3", "X-WP-TotalPages": "2" },
        })
      );

      const { getAllPostSlugs } = await import("@/lib/wordpress");
      const slugs = await getAllPostSlugs();

      expect(slugs).toEqual([
        { slug: "post-1" },
        { slug: "post-2" },
        { slug: "post-3" },
      ]);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });
  });

  describe("getAllPostsForSitemap", () => {
    it("returns slug and modified for all posts", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse(
          [
            { slug: "a", modified: "2025-01-01" },
            { slug: "b", modified: "2025-01-02" },
          ],
          {
            headers: { "X-WP-Total": "2", "X-WP-TotalPages": "1" },
          }
        )
      );

      const { getAllPostsForSitemap } = await import("@/lib/wordpress");
      const result = await getAllPostsForSitemap();

      expect(result).toEqual([
        { slug: "a", modified: "2025-01-01" },
        { slug: "b", modified: "2025-01-02" },
      ]);
    });

    it("returns empty array on failure", async () => {
      mockFetch.mockRejectedValueOnce(new Error("fail"));

      const { getAllPostsForSitemap } = await import("@/lib/wordpress");
      const result = await getAllPostsForSitemap();

      expect(result).toEqual([]);
    });
  });

  describe("getAllCategories", () => {
    it("fetches categories with per_page=100", async () => {
      const categories = [{ id: 1, name: "News" }];
      mockFetch.mockResolvedValueOnce(mockResponse(categories));

      const { getAllCategories } = await import("@/lib/wordpress");
      const result = await getAllCategories();

      expect(result).toEqual(categories);
      const fetchUrl = mockFetch.mock.calls[0][0] as string;
      expect(fetchUrl).toContain("per_page=100");
    });

    it("returns empty array on failure", async () => {
      mockFetch.mockRejectedValueOnce(new Error("fail"));

      const { getAllCategories } = await import("@/lib/wordpress");
      const result = await getAllCategories();

      expect(result).toEqual([]);
    });
  });

  describe("getAllTags", () => {
    it("fetches tags with per_page=100", async () => {
      const tags = [{ id: 1, name: "JavaScript" }];
      mockFetch.mockResolvedValueOnce(mockResponse(tags));

      const { getAllTags } = await import("@/lib/wordpress");
      const result = await getAllTags();

      expect(result).toEqual(tags);
      const fetchUrl = mockFetch.mock.calls[0][0] as string;
      expect(fetchUrl).toContain("per_page=100");
    });
  });

  describe("getAllAuthors", () => {
    it("fetches authors with per_page=100", async () => {
      const authors = [{ id: 1, name: "Admin" }];
      mockFetch.mockResolvedValueOnce(mockResponse(authors));

      const { getAllAuthors } = await import("@/lib/wordpress");
      const result = await getAllAuthors();

      expect(result).toEqual(authors);
      const fetchUrl = mockFetch.mock.calls[0][0] as string;
      expect(fetchUrl).toContain("/users");
    });
  });

  describe("getProducts", () => {
    it("fetches products from the public WooCommerce Store API", async () => {
      const products = [{ id: 1, name: "Product 1" }];
      mockFetch.mockResolvedValueOnce(mockResponse(products));

      const { getProducts } = await import("@/lib/wordpress");
      const result = await getProducts();

      expect(result).toEqual(products);
      expect(mockFetch.mock.calls[0][0]).toContain(
        "/wp-json/wc/store/v1/products"
      );
      expect(mockFetch.mock.calls[0][0]).toContain("per_page=100");
    });

    it("returns an empty list when the product API is unavailable", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      const { getProducts } = await import("@/lib/wordpress");
      await expect(getProducts()).resolves.toEqual([]);
    });
  });

  describe("getWordPressSiteChrome", () => {
    it("loads and parses the WordPress menu and footer with cache tags", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse(`
          <nav class="wpr-nav-menu-container">
            <a href="https://example.com/">Home</a>
            <a href="/login/">Login</a>
            <a href="https://farm2hope.com/shopping/">Shopping</a>
          </nav>
          <nav class="wpr-mobile-nav-menu-container">
            <a href="/mobile/">Mobile</a>
          </nav>
          <p>©2026. Farm &amp; Hope</p>
          <nav class="wpr-nav-menu-container">
            <a href="/contact/">Contact</a>
            <a href="/terms.pdf">T&#038;C</a>
            <a href="https://farm2hope.com/shopping/">Shopping</a>
          </nav>
        `)
      );

      const { getWordPressSiteChrome } = await import("@/lib/wordpress");
      const result = await getWordPressSiteChrome();

      expect(result.menu).toEqual([
        { label: "Home", href: "/" },
        { label: "Shopping", href: "/products/" },
        { label: "Login", href: "/login/" },
      ]);
      expect(result.footer).toEqual({
        links: [
          { label: "Contact", href: "/contact/" },
          { label: "T&C", href: "/terms.pdf" },
          { label: "Shopping", href: "/products/" },
        ],
        copyright: "©2026. Farm & Hope",
      });
      expect(mockFetch.mock.calls[0][1].next.tags).toEqual([
        "wordpress",
        "wordpress-menu",
        "wordpress-footer",
      ]);
      expect(mockFetch.mock.calls[0][1].next.revalidate).toBe(3600);
    });

    it("falls back to configured links when WordPress is unavailable", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      const { getWordPressSiteChrome } = await import("@/lib/wordpress");
      const result = await getWordPressSiteChrome();

      expect(result.menu.slice(0, 2)).toEqual([
        { label: "Home", href: "/" },
        { label: "Shopping", href: "/products/" },
      ]);
      expect(result.footer.links.length).toBeGreaterThan(0);
      expect(result.footer.links).toContainEqual({
        label: "Shopping",
        href: "/products/",
      });
    });
  });

  describe("getProductBySlug", () => {
    it("fetches a product by slug from the WooCommerce Store API", async () => {
      const product = {
        id: 16342,
        name: "Product 1",
        slug: "product-1",
        description: "<p>Product details</p>",
      };
      mockFetch.mockResolvedValueOnce(mockResponse([product]));

      const { getProductBySlug } = await import("@/lib/wordpress");
      const result = await getProductBySlug("product-1");

      expect(result).toEqual(product);
      expect(mockFetch.mock.calls[0][0]).toContain(
        "/wp-json/wc/store/v1/products"
      );
      expect(mockFetch.mock.calls[0][0]).toContain("slug=product-1");
    });

    it("returns undefined when the product slug does not exist", async () => {
      mockFetch.mockResolvedValueOnce(mockResponse([]));

      const { getProductBySlug } = await import("@/lib/wordpress");
      await expect(getProductBySlug("missing")).resolves.toBeUndefined();
    });
  });

  describe("WordPressAPIError", () => {
    it("includes status and endpoint", async () => {
      mockFetch.mockResolvedValue(
        mockResponse(null, { ok: false, status: 404, statusText: "Not Found" })
      );

      const { getPostById, WordPressAPIError } = await import(
        "@/lib/wordpress"
      );

      await expect(getPostById(999)).rejects.toThrow(WordPressAPIError);
      await expect(getPostById(999)).rejects.toThrow("Not Found");
    });
  });

  describe("error handling", () => {
    it("getCategoryById throws on 404", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse(null, { ok: false, status: 404, statusText: "Not Found" })
      );

      const { getCategoryById } = await import("@/lib/wordpress");
      await expect(getCategoryById(999)).rejects.toThrow("Not Found");
    });

    it("getAuthorById throws on 404", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse(null, { ok: false, status: 404, statusText: "Not Found" })
      );

      const { getAuthorById } = await import("@/lib/wordpress");
      await expect(getAuthorById(999)).rejects.toThrow("Not Found");
    });
  });
});
