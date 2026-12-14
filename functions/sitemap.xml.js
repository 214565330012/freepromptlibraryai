const SUPABASE_URL = "https://poktxcaedrrhwfgbiosz.supabase.co";
const SUPABASE_KEY = "sb_publishable_4fKPJL2HrWg0-TI90Y2uLw_VyM5xtHn";
const SITE_ORIGIN = "https://aiartistcraft.com";

function xmlEscape(value) {
  return String(value ?? "").replace(/[<>&'"]/g, ch => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;"
  })[ch]);
}

function slugify(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function fetchAll(table, query) {
  const rows = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const url = `${SUPABASE_URL}/rest/v1/${table}?${query}&limit=${pageSize}&offset=${offset}`;
    const response = await fetch(url, {
      headers: { apikey: SUPABASE_KEY, Accept: "application/json" }
    });
    if (!response.ok) throw new Error(`Supabase ${table} request failed: ${response.status}`);
    const batch = await response.json();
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
    const [prompts, categories, sapuaItems] = await Promise.all([
      fetchAll("prompts", "select=id,updated_at&status=eq.published"),
      fetchAll("prompt_categories", "select=id,name,updated_at&is_published=eq.true"),
      fetchAll("sapua_items", "select=id,updated_at&is_published=eq.true")
    ]);

    const entries = new Map();
    const add = (path, updatedAt) => {
      const loc = `${SITE_ORIGIN}${path}`;
      const old = entries.get(loc);
      if (!old || (updatedAt && (!old.updatedAt || Date.parse(updatedAt) > Date.parse(old.updatedAt)))) {
        entries.set(loc, { loc, updatedAt });
      }
    };

    add("/");
    add("/all-prompts.html");
    add("/all-prompts.html?view=photo");
    add("/all-prompts.html?view=celebration");
    add("/sapua.html");
    add("/story.html");
    for (const slug of ["about", "contact", "privacy", "terms", "disclaimer", "dmca"]) {
      add(`/page.html?slug=${slug}`);
    }

    for (const prompt of prompts) {
      if (prompt.id !== null && prompt.id !== undefined) {
        add(`/prompt.html?id=${encodeURIComponent(prompt.id)}`, prompt.updated_at);
      }
    }
    for (const category of categories) {
      if (category.id !== null && category.id !== undefined && category.name) {
        add(`/category.html?id=${encodeURIComponent(category.id)}&slug=${encodeURIComponent(slugify(category.name))}`, category.updated_at);
      }
    }
    for (const item of sapuaItems) {
      if (item.id !== null && item.id !== undefined) {
        add(`/sapua.html?id=${encodeURIComponent(item.id)}`, item.updated_at);
      }
    }

    const body = `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
      [...entries.values()].map(item => urlEntry(item.loc, item.updatedAt)).join("") +
      `</urlset>`;

    return new Response(body, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300"
      }
    });
  } catch (error) {
    return new Response("Sitemap generation failed. Please try again later.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
}
