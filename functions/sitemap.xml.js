import { categoryPath, fetchRows, promptPath, sapuaPath, SITE_ORIGIN } from "./_shared/seo.js";

const GUIDE_SLUGS = [
  "gemini-photo-editing-guide",
  "preserve-exact-face-identity",
  "lighting-and-camera-keywords",
  "aspect-ratios-guide",
  "fix-ai-face-distortion",
  "sapua-google-flow-video-tutorial",
  "indian-traditional-saree-portrait-tips",
  "double-exposure-portrait-guide",
  "couple-and-wedding-photo-prompts-guide",
  "responsible-ai-photo-editing-checklist"
];

function xmlEscape(value) {
  return String(value ?? "").replace(/[<>&'"]/g, char => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;"
  })[char]);
}

async function fetchAll(table, query) {
  const rows = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const batch = await fetchRows(table, `${query}&limit=${pageSize}&offset=${offset}`);
    rows.push(...batch);
    if (batch.length < pageSize) break;
  }
  return rows;
}

function urlEntry(loc, lastmod) {
  const safeLoc = xmlEscape(loc);
  const date = lastmod && !Number.isNaN(Date.parse(lastmod))
    ? `<lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod>`
    : "";
  return `<url><loc>${safeLoc}</loc>${date}</url>`;
}

export async function onRequestGet() {
  try {
    const [prompts, categories, sapuaItems, categoryLinks] = await Promise.all([
      fetchAll("prompts", "select=id,title,type,category,updated_at&status=eq.published"),
      fetchAll("prompt_categories", "select=id,name,updated_at&is_published=eq.true"),
      fetchAll("sapua_items", "select=id,title,updated_at&is_published=eq.true"),
      fetchAll("prompt_category_items", "select=category_id,prompt_id").catch(() => [])
    ]);

    const publishedPromptIds = new Set(prompts.map(p => String(p.id)));
    const linkedCategoryIds = new Set();
    for (const link of categoryLinks) {
      if (publishedPromptIds.has(String(link.prompt_id))) {
        linkedCategoryIds.add(String(link.category_id));
      }
    }
    const promptCategoryNames = new Set(
      prompts.map(p => String(p.category || "").trim().toLowerCase()).filter(Boolean)
    );

    const entries = new Map();
    const add = (path, updatedAt) => {
      const loc = `${SITE_ORIGIN}${path}`;
      const existing = entries.get(loc);
      if (!existing || (updatedAt && (!existing.updatedAt || Date.parse(updatedAt) > Date.parse(existing.updatedAt)))) {
        entries.set(loc, { loc, updatedAt });
      }
    };

    // Clean extensionless canonical URLs only (zero .html redirects, no duplicate views, no Coming Soon pages)
    add("/");
    add("/all-prompts");
    add("/all-prompts?view=celebration");
    add("/category");
    add("/sapua");
    add("/prompt-builder", "2026-12-26");
    add("/guides", "2026-12-25");
    for (const slug of GUIDE_SLUGS) {
      add(`/guides/${slug}`, "2026-12-25");
    }
    for (const slug of ["about", "contact", "privacy", "terms", "disclaimer", "dmca"]) {
      add(`/page?slug=${slug}`);
    }

    for (const prompt of prompts) {
      if (prompt.id !== null && prompt.id !== undefined && prompt.title) {
        add(promptPath(prompt), prompt.updated_at);
      }
    }
    for (const category of categories) {
      if (category.id !== null && category.id !== undefined && category.name) {
        const hasPrompts = linkedCategoryIds.has(String(category.id))
          || promptCategoryNames.has(String(category.name).trim().toLowerCase());
        if (hasPrompts) add(categoryPath(category), category.updated_at);
      }
    }
    for (const item of sapuaItems) {
      if (item.id !== null && item.id !== undefined && item.title) {
        add(sapuaPath(item), item.updated_at);
      }
    }

    const body = `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
      [...entries.values()].map(item => urlEntry(item.loc, item.updatedAt)).join("") +
      `</urlset>`;

    return new Response(body, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600"
      }
    });
  } catch (error) {
    console.error("Sitemap generation failed", error);
    return new Response("Sitemap generation failed. Please try again later.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "60" }
    });
  }
}
