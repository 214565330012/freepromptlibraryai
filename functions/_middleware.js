import { categoryPath, fetchRows, promptPath, sapuaPath } from "./_shared/seo.js";

const VALID_INFO_SLUGS = new Set(["about", "contact", "privacy", "terms", "disclaimer", "dmca"]);
const PAGE_TITLES = {
  about: "About Us | AI Artist Craft",
  contact: "Contact Us | AI Artist Craft",
  privacy: "Privacy Policy | AI Artist Craft",
  terms: "Terms & Conditions | AI Artist Craft",
  disclaimer: "Disclaimer | AI Artist Craft",
  dmca: "DMCA | AI Artist Craft"
};
const PAGE_DESCRIPTIONS = {
  about: "Learn more about AI Artist Craft and our free AI photo editing and Sapua video prompt library.",
  contact: "Contact AI Artist Craft for support, feedback, suggestions, or complaints.",
  privacy: "Read the AI Artist Craft Privacy Policy.",
  terms: "Read the AI Artist Craft Terms and Conditions.",
  disclaimer: "Read the AI Artist Craft Disclaimer.",
  dmca: "Read the AI Artist Craft DMCA and copyright policy."
};

function slugifyLocal(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function redirect301(url, pathWithQuery) {
  return Response.redirect(new URL(pathWithQuery, url.origin).toString(), 301);
}

function htmlEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function replaceOrInsertHeadTag(html, pattern, tag) {
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<\/head>/i, `${tag}\n</head>`);
}

function applyCanonicalAndMeta(html, canonical, title, description) {
  let out = replaceOrInsertHeadTag(
    html,
    /<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>/i,
    `<link rel="canonical" href="${htmlEscape(canonical)}">`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\b(?=[^>]*\bproperty\s*=\s*["']og:url["'])[^>]*>/i,
    `<meta property="og:url" content="${htmlEscape(canonical)}">`
  );
  if (title) {
    out = replaceOrInsertHeadTag(out, /<title\b[^>]*>[\s\S]*?<\/title>/i, `<title>${htmlEscape(title)}</title>`);
    out = replaceOrInsertHeadTag(
      out,
      /<meta\b(?=[^>]*\bproperty\s*=\s*["']og:title["'])[^>]*>/i,
      `<meta property="og:title" content="${htmlEscape(title)}">`
    );
  }
  if (description) {
    out = replaceOrInsertHeadTag(
      out,
      /<meta\b(?=[^>]*\bname\s*=\s*["']description["'])[^>]*>/i,
      `<meta name="description" content="${htmlEscape(description)}">`
    );
    out = replaceOrInsertHeadTag(
      out,
      /<meta\b(?=[^>]*\bproperty\s*=\s*["']og:description["'])[^>]*>/i,
      `<meta property="og:description" content="${htmlEscape(description)}">`
    );
  }
  return out;
}

// Single-hop 301 redirects from legacy .html / query-string URLs to clean canonical URLs,
// plus accurate SSR canonical tags for /page?slug=... and /all-prompts?view=celebration.
export async function onRequest(context) {
  const request = context.request;
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") return context.next();

  const url = new URL(request.url);
  const path = url.pathname;
  const search = url.searchParams;

  // 1. Legacy homepage
  if (path === "/index.html") {
    return redirect301(url, "/");
  }

  // 2. Legacy /prompt and /prompt.html
  if (path === "/prompt.html" || path === "/prompt") {
    const id = (search.get("id") || "").trim();
    if (!id || !/^\d+$/.test(id)) {
      return redirect301(url, "/all-prompts");
    }
    try {
      const rows = await fetchRows("prompts", `select=id,title,type&id=eq.${encodeURIComponent(id)}&status=eq.published&limit=1`);
      if (rows && rows[0]) {
        return redirect301(url, promptPath(rows[0]));
      }
    } catch (error) {
      console.warn("Middleware prompt redirect lookup failed:", error);
    }
    return context.next();
  }

  // 3. Legacy /category and /category.html with ?id= or ?slug=
  if (path === "/category.html" || path === "/category") {
    const id = (search.get("id") || "").trim();
    const slug = (search.get("slug") || "").trim().toLowerCase();
    if (id && /^\d+$/.test(id)) {
      try {
        const rows = await fetchRows("prompt_categories", `select=id,name&id=eq.${encodeURIComponent(id)}&is_published=eq.true&limit=1`);
        if (rows && rows[0]) {
          return redirect301(url, categoryPath(rows[0]));
        }
      } catch (error) {
        console.warn("Middleware category id redirect lookup failed:", error);
      }
    } else if (slug) {
      try {
        const rows = await fetchRows("prompt_categories", "select=id,name&is_published=eq.true&limit=1000");
        const match = (rows || []).find((cat) => slugifyLocal(cat.name) === slugifyLocal(slug));
        if (match) {
          return redirect301(url, categoryPath(match));
        }
      } catch (error) {
        console.warn("Middleware category slug redirect lookup failed:", error);
      }
    }
    if (path === "/category.html") {
      return redirect301(url, `/category${url.search}`);
    }
    return context.next();
  }

  // 4. Legacy /sapua and /sapua.html with ?id=
  if (path === "/sapua.html" || path === "/sapua") {
    const id = (search.get("id") || "").trim();
    if (id && /^\d+$/.test(id)) {
      try {
        const rows = await fetchRows("sapua_items", `select=id,title&id=eq.${encodeURIComponent(id)}&is_published=eq.true&limit=1`);
        if (rows && rows[0]) {
          return redirect301(url, sapuaPath(rows[0]));
        }
      } catch (error) {
        console.warn("Middleware sapua redirect lookup failed:", error);
      }
    }
    if (path === "/sapua.html") {
      return redirect301(url, `/sapua${url.search}`);
    }
    return context.next();
  }

  // 5. All Photo Prompts page (/all-prompts) — video prompts live on /sapua
  if (path === "/all-prompts.html" || path === "/all-prompts") {
    const view = (search.get("view") || "").trim().toLowerCase();
    if (view === "video") {
      return redirect301(url, "/sapua");
    }
    if (view === "photo" || view === "all") {
      return redirect301(url, "/all-prompts");
    }
    if (path === "/all-prompts.html") {
      return redirect301(url, view === "celebration" ? "/all-prompts?view=celebration" : "/all-prompts");
    }
    if (view === "celebration") {
      const response = await context.next();
      const contentType = response.headers.get("Content-Type") || "";
      if (response.status === 200 && contentType.includes("text/html") && method === "GET") {
        const html = applyCanonicalAndMeta(
          await response.text(),
          "https://aiartistcraft.com/all-prompts?view=celebration",
          "All Celebration Prompts | AI Artist Craft",
          "Explore free AI birthday, baby birthday, wedding, festival, engagement and mehendi photo prompts."
        );
        const headers = new Headers(response.headers);
        headers.set("Content-Type", "text/html; charset=utf-8");
        headers.delete("Content-Length");
        return new Response(html, { status: 200, headers });
      }
      return response;
    }
    return context.next();
  }

  // 6. Information pages (/page?slug=...)
  if (path === "/page.html" || path === "/page") {
    const rawSlug = (search.get("slug") || "about").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    const slug = VALID_INFO_SLUGS.has(rawSlug) ? rawSlug : "about";
    if (path === "/page.html") {
      return redirect301(url, `/page?slug=${encodeURIComponent(slug)}`);
    }
    const response = await context.next();
    const contentType = response.headers.get("Content-Type") || "";
    if (response.status === 200 && contentType.includes("text/html") && method === "GET") {
      const canonical = `https://aiartistcraft.com/page?slug=${encodeURIComponent(slug)}`;
      const html = applyCanonicalAndMeta(
        await response.text(),
        canonical,
        PAGE_TITLES[slug] || "Information | AI Artist Craft",
        PAGE_DESCRIPTIONS[slug] || "Information and support page for AI Artist Craft."
      );
      const headers = new Headers(response.headers);
      headers.set("Content-Type", "text/html; charset=utf-8");
      headers.delete("Content-Length");
      return new Response(html, { status: 200, headers });
    }
    return response;
  }

  return context.next();
}
