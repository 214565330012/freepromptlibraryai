import {
  categoryPath,
  fetchRows,
  promptPath,
  renderCategoryDirectoryHtml,
  renderPromptListHtml,
  renderSapuaGridHtml,
  sapuaPath,
  setElementInnerHtmlById
} from "./_shared/seo.js";

function normalizeName(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isPhotoPrompt(prompt) {
  const type = normalizeName(prompt?.type || prompt?.prompt_type || "photo");
  return type === "photo" || type === "image" || type === "photo prompt" || type.startsWith("photo ");
}

function isCelebrationCategoryName(name) {
  const value = ` ${normalizeName(name)} `;
  return ["birthday", "wedding", "festival", "engagement", "mehendi"].some(term => value.includes(` ${term} `));
}

function sameCategoryName(prompt, categoryName) {
  const p = normalizeName(prompt?.category);
  const c = normalizeName(categoryName);
  return Boolean(p && c && (p === c || p === c.replace(/ prompt$/, "") || c === p.replace(/ prompt$/, "")));
}

function htmlResponse(html, sourceResponse, maxAge = 120) {
  const headers = new Headers(sourceResponse.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=600`);
  headers.delete("Content-Length");
  return new Response(html, { status: 200, headers });
}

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
  return out;
}

// Single-hop 301 redirects from legacy .html / query-string URLs to clean canonical URLs,
// plus full SSR content & canonical tags for /page?slug=... and /all-prompts?view=celebration.
export async function onRequest(context) {
  const request = context.request;
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const path = url.pathname;
  const lowerPath = path.toLowerCase();

  // Block direct public access to SQL migration/schema files
  if (lowerPath === "/supabase" || lowerPath.startsWith("/supabase/") || lowerPath.endsWith(".sql")) {
    return new Response("Not Found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  }

  if (method !== "GET" && method !== "HEAD") return context.next();

  const search = url.searchParams;

  // 1. Legacy homepage & guides .html redirects + SSR homepage prompt grids
  if (path === "/index.html") {
    return redirect301(url, "/");
  }
  if (path === "/" && method === "GET") {
    const response = await context.next();
    const contentType = response.headers.get("Content-Type") || "";
    if (response.status !== 200 || !contentType.includes("text/html")) return response;
    let html = await response.text();
    try {
      const [promptsRes, sapuaRes] = await Promise.allSettled([
        fetchRows("prompts", "select=id,title,type,category,content_text,prompt_en,about_text,thumbnail_url,image_url&status=eq.published&order=sort_order.asc,id.desc&limit=60"),
        fetchRows("sapua_items", "select=id,title,thumbnail_url,image_url&is_published=eq.true&order=sort_order.asc,id.asc&limit=12")
      ]);
      const prompts = promptsRes.status === "fulfilled" && Array.isArray(promptsRes.value) ? promptsRes.value : [];
      const sapuaItems = sapuaRes.status === "fulfilled" && Array.isArray(sapuaRes.value) ? sapuaRes.value : [];
      if (prompts.length) {
        const photos = prompts.filter(isPhotoPrompt);
        const videos = prompts.filter(p => !isPhotoPrompt(p));
        html = setElementInnerHtmlById(html, "latestGrid", renderPromptListHtml(prompts.slice(0, 24), { newTag: true }));
        html = setElementInnerHtmlById(html, "photoGrid", renderPromptListHtml(photos.slice(0, 12)));
        if (videos.length) {
          html = setElementInnerHtmlById(html, "videoGrid", renderPromptListHtml(videos.slice(0, 12)));
        }
      }
      if (sapuaItems.length) {
        html = setElementInnerHtmlById(html, "homeSapuaGrid", renderSapuaGridHtml(sapuaItems.slice(0, 8), "home"));
      } else {
        html = setElementInnerHtmlById(html, "homeSapuaGrid", '<p class="home-sapua-empty">Explore our Sapua video prompt collection on the <a href="/sapua">Sapua page</a>.</p>');
      }
    } catch (error) {
      console.warn("Homepage SSR lookup failed:", error);
    }
    return htmlResponse(html, response);
  }
  if (path === "/guides.html") {
    return redirect301(url, "/guides");
  }
  if (path === "/prompt-builder.html") {
    return redirect301(url, "/prompt-builder");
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
    if (!id && !slug && method === "GET") {
      const response = await context.next();
      const contentType = response.headers.get("Content-Type") || "";
      if (response.status !== 200 || !contentType.includes("text/html")) return response;
      let html = await response.text();
      try {
        const [cats, prompts] = await Promise.all([
          fetchRows("prompt_categories", "select=id,name&is_published=eq.true&order=sort_order.asc,name.asc&limit=500"),
          fetchRows("prompts", "select=id,category&status=eq.published&limit=1000")
        ]);
        const publishedIds = new Set((prompts || []).map(p => String(p.id)));
        let links = [];
        try {
          links = await fetchRows("prompt_category_items", "select=category_id,prompt_id&limit=5000");
        } catch (_) {
          links = [];
        }
        const linkMap = new Map();
        (links || []).forEach(l => {
          const k = String(l.category_id);
          if (!linkMap.has(k)) linkMap.set(k, new Set());
          linkMap.get(k).add(String(l.prompt_id));
        });
        const entries = (cats || []).map(category => {
          const linked = linkMap.get(String(category.id)) || new Set();
          const count = [...linked].filter(pid => publishedIds.has(pid)).length || (prompts || []).filter(p => sameCategoryName(p, category.name)).length;
          return { category, count };
        }).filter(entry => entry.count > 0);
        html = applyCanonicalAndMeta(
          html,
          "https://aiartistcraft.com/category",
          "Browse AI Prompt Categories | AI Artist Craft",
          "Explore published AI photo editing and video prompt categories on AI Artist Craft."
        );
        html = setElementInnerHtmlById(html, "categoryTitle", "Browse Categories");
        html = setElementInnerHtmlById(html, "categoryDescription", "Choose a category to explore its published AI photo and video prompts.");
        if (entries.length) {
          html = setElementInnerHtmlById(html, "categoryPromptGrid", renderCategoryDirectoryHtml(entries));
          html = setElementInnerHtmlById(html, "categoryPageState", "");
        } else {
          html = setElementInnerHtmlById(html, "categoryPageState", "No published categories are available right now.");
        }
      } catch (error) {
        console.warn("Category directory SSR lookup failed:", error);
      }
      return htmlResponse(html, response);
    }
    return context.next();
  }

  // 4. Legacy /sapua and /sapua.html with ?id= + SSR collection view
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
    if (!id && method === "GET") {
      const response = await context.next();
      const contentType = response.headers.get("Content-Type") || "";
      if (response.status !== 200 || !contentType.includes("text/html")) return response;
      let html = await response.text();
      try {
        const items = await fetchRows("sapua_items", "select=id,title,thumbnail_url,image_url&is_published=eq.true&order=sort_order.asc,id.asc&limit=100");
        if (Array.isArray(items) && items.length) {
          html = setElementInnerHtmlById(html, "sapuaCollectionGrid", renderSapuaGridHtml(items, "collection"));
        } else {
          html = setElementInnerHtmlById(html, "sapuaCollectionGrid", '<p class="sapua-empty">No published Sapua video prompts are available yet.</p>');
        }
      } catch (error) {
        console.warn("Sapua collection SSR lookup failed:", error);
      }
      return htmlResponse(html, response);
    }
    return context.next();
  }

  // 5. All Photo Prompts page (/all-prompts) with SSR prompt cards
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
    if (method === "GET") {
      const response = await context.next();
      const contentType = response.headers.get("Content-Type") || "";
      if (response.status !== 200 || !contentType.includes("text/html")) return response;
      let html = await response.text();
      if (view === "celebration") {
        html = applyCanonicalAndMeta(
          html,
          "https://aiartistcraft.com/all-prompts?view=celebration",
          "All Celebration Prompts | AI Artist Craft",
          "Explore free AI birthday, baby birthday, wedding, festival, engagement and mehendi photo prompts."
        );
      }
      try {
        const prompts = await fetchRows("prompts", "select=id,title,type,category,content_text,prompt_en,about_text,thumbnail_url,image_url&status=eq.published&order=sort_order.asc,id.desc&limit=200");
        let list = (prompts || []).filter(isPhotoPrompt);
        if (view === "celebration") {
          const cats = await fetchRows("prompt_categories", "select=id,name&is_published=eq.true&limit=500");
          const celebCats = (cats || []).filter(c => isCelebrationCategoryName(c.name));
          const celebNames = new Set(celebCats.map(c => normalizeName(c.name)));
          let celebIds = new Set();
          if (celebCats.length) {
            const idList = celebCats.map(c => c.id).filter(v => /^\d+$/.test(String(v))).join(",");
            if (idList) {
              try {
                const links = await fetchRows("prompt_category_items", `select=prompt_id&category_id=in.(${idList})&limit=2000`);
                celebIds = new Set((links || []).map(x => String(x.prompt_id)));
              } catch (_) {}
            }
          }
          list = list.filter(item => celebIds.has(String(item.id)) || celebNames.has(normalizeName(item.category)));
        }
        const shown = list.slice(0, 24);
        if (shown.length) {
          html = setElementInnerHtmlById(html, "allPromptsGrid", renderPromptListHtml(shown));
          html = setElementInnerHtmlById(html, "allPromptsCount", `Showing 1–${shown.length} of ${list.length} photo prompts`);
        } else {
          html = setElementInnerHtmlById(html, "allPromptsGrid", "");
          html = setElementInnerHtmlById(html, "allPromptsCount", "No published photo prompts found.");
        }
      } catch (error) {
        console.warn("All-prompts SSR lookup failed:", error);
      }
      return htmlResponse(html, response);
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
