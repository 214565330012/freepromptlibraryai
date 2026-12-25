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
  about: "Learn more about AI Artist Craft, our editorial approach, and our free AI photo editing prompts, Sapua video prompts, and guides.",
  contact: "Contact AI Artist Craft for support, feedback, copyright inquiries, suggestions, or complaints.",
  privacy: "Read the AI Artist Craft Privacy Policy explaining cookies, analytics, ads, and data handling.",
  terms: "Read the AI Artist Craft Terms and Conditions for using our prompts, guides, and website.",
  disclaimer: "Read the AI Artist Craft Disclaimer regarding AI-generated outputs and third-party tools.",
  dmca: "Read the AI Artist Craft DMCA and copyright takedown policy."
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

function brandClean(value) {
  return String(value ?? "").replace(/FreePromptLibraryAI/gi, "AI Artist Craft");
}

function linkifyPolicyTerms(value) {
  let text = htmlEscape(brandClean(value));
  const links = [["Terms & Conditions", "terms"], ["Privacy Policy", "privacy"], ["Disclaimer", "disclaimer"]];
  for (const [label, target] of links) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("(^|[^A-Za-z0-9_/-])(" + escaped + ")(?![A-Za-z0-9_])", "gi");
    text = text.replace(re, (_match, prefix, word) => `${prefix}<a href="/page?slug=${target}">${word}</a>`);
  }
  return text.replace(/\r?\n/g, "<br>");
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

function injectInfoPageContent(html, slug, page) {
  const titleText = brandClean(page?.title || PAGE_TITLES[slug]?.replace(/\s*\|\s*AI Artist Craft$/, "") || "Information");
  const introText = brandClean(page?.intro || "");
  const sections = Array.isArray(page?.sections) ? page.sections : [];
  let sectionsHtml = sections.map((section) => {
    const heading = htmlEscape(brandClean(section?.heading || ""));
    const content = linkifyPolicyTerms(section?.content || "");
    return `<section class="content-page-section">${heading ? `<h2>${heading}</h2>` : ""}<p>${content}</p></section>`;
  }).join("");

  if (slug === "contact" && (!sectionsHtml || sectionsHtml.length < 250)) {
    sectionsHtml += `<section class="content-page-section"><h2>Direct Support Email</h2><p>For general questions, broken prompt reports, partnership inquiries, or feedback, please write to <a href="mailto:contact@aiartistcraft.com">contact@aiartistcraft.com</a>. We typically respond within 24–48 business hours.</p></section>` +
      `<section class="content-page-section"><h2>Copyright, Attribution &amp; DMCA</h2><p>If you believe any image, sample, or text on AI Artist Craft infringes your rights, please review our <a href="/page?slug=dmca">DMCA policy</a> and send us the exact page URL along with ownership details so we can review and address your request promptly.</p></section>` +
      `<section class="content-page-section"><h2>Suggest a Prompt or Guide</h2><p>Looking for a specific Gemini photo editing tutorial, traditional outfit prompt, or Sapua video workflow? Submit your suggestion using the form below and our editorial team will review it.</p></section>`;
  }

  let out = html.replace(
    /<h1 id="contentPageTitle">[\s\S]*?<\/h1>/i,
    `<h1 id="contentPageTitle">${htmlEscape(titleText)}</h1>`
  );
  if (introText) {
    out = out.replace(
      /<p class="content-page-intro" id="contentPageIntro">[\s\S]*?<\/p>/i,
      `<p class="content-page-intro" id="contentPageIntro">${htmlEscape(introText)}</p>`
    );
  }
  if (sectionsHtml) {
    out = out.replace(
      /<div id="contentPageSections" class="content-page-sections">[\s\S]*?<\/div>/i,
      `<div id="contentPageSections" class="content-page-sections">${sectionsHtml}</div>`
    );
  }
  if (slug !== "contact") {
    out = out.replace(/<section class="content-card complaint-track-link">[\\s\\S]*?<\\/section>/i, "");
  }
  return out;
}

// Single-hop 301 redirects from legacy .html / query-string URLs to clean canonical URLs,
// plus full SSR content & canonical tags for /page?slug=... and /all-prompts?view=celebration.
export async function onRequest(context) {
  const request = context.request;
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") return context.next();

  const url = new URL(request.url);
  const path = url.pathname;
  const search = url.searchParams;

  // 1. Legacy homepage & guides .html redirects
  if (path === "/index.html") {
    return redirect301(url, "/");
  }
  if (path === "/guides.html") {
    return redirect301(url, "/guides");
  }
  if (path.startsWith("/guides/") && path.endsWith(".html")) {
    return redirect301(url, path.slice(0, -5));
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

  // 6. Information & policy pages (/page?slug=...) with full SSR HTML content for crawlers & AdSense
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
      let html = applyCanonicalAndMeta(
        await response.text(),
        canonical,
        PAGE_TITLES[slug] || "Information | AI Artist Craft",
        PAGE_DESCRIPTIONS[slug] || "Information and support page for AI Artist Craft."
      );
      try {
        const rows = await fetchRows("content_pages", `select=slug,title,intro,sections,is_published&slug=eq.${encodeURIComponent(slug)}&limit=1`);
        const page = rows && rows[0];
        if (page && page.is_published !== false) {
          html = injectInfoPageContent(html, slug, page);
        } else if (slug === "contact") {
          html = injectInfoPageContent(html, slug, { title: "Contact Us", intro: "Get in touch with AI Artist Craft.", sections: [] });
        }
      } catch (error) {
        console.warn("Middleware content_pages SSR lookup failed:", error);
      }
      const headers = new Headers(response.headers);
      headers.set("Content-Type", "text/html; charset=utf-8");
      headers.set("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
      headers.delete("Content-Length");
      return new Response(html, { status: 200, headers });
    }
    return response;
  }

  return context.next();
}
