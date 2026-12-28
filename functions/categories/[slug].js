import { categoryPath, fetchRows, makeDescription, notFound, parseIdFromSlug, promptPath, redirectToCanonical, renderPromptListHtml, serveSeoPage, temporaryError } from "../_shared/seo.js";
import { getCategoryGuide } from "../_shared/category-guides.js";

export async function onRequestGet(context) {
  try {
    const parsed = parseIdFromSlug(context.params.slug);
    if (!parsed) return notFound();
    const categoryRows = await fetchRows("prompt_categories", `select=id,name,name_hi,updated_at,is_published,seo_title_en,seo_title_hi,seo_description_en,seo_description_hi,seo_search_phrases&id=eq.${encodeURIComponent(parsed.id)}&is_published=eq.true&limit=1`);
    const category = categoryRows[0];
    if (!category) return notFound();
    const canonical = categoryPath(category);
    if (canonical !== new URL(context.request.url).pathname) return redirectToCanonical(context, canonical);

    let linkRows = [];
    try {
      linkRows = await fetchRows("prompt_category_items", `select=prompt_id&category_id=eq.${encodeURIComponent(category.id)}&limit=1000`);
    } catch (linkError) {
      console.warn("Category prompt-link lookup unavailable; using category-name fallback.", linkError);
    }
    const linkedIds = [...new Set((linkRows || []).map(row => String(row.prompt_id)).filter(value => /^\d+$/.test(value)))];
    let prompts = [];
    if (linkedIds.length) {
      const inList = linkedIds.join(",");
      prompts = await fetchRows("prompts", `select=id,title,type,category,about_text,prompt_en,image_url,thumbnail_url,updated_at&status=eq.published&id=in.(${inList})&limit=1000`);
    }
    // Keep the category-name fallback in sync with the browser renderer, which includes
    // both explicitly linked prompts and prompts whose category field matches the name.
    const namedPrompts = await fetchRows("prompts", `select=id,title,type,category,about_text,prompt_en,image_url,thumbnail_url,updated_at&status=eq.published&category=eq.${encodeURIComponent(category.name)}&limit=1000`);
    const byId = new Map();
    [...prompts, ...namedPrompts].forEach(prompt => byId.set(String(prompt.id), prompt));
    prompts = [...byId.values()].sort((a, b) => Number(a.id) - Number(b.id));
    const title = category.seo_title_en || category.seo_title_hi || `${category.name} AI Photo Prompts Copy-Paste | AI Artist Craft`;
    const description = makeDescription(category.seo_description_en || category.seo_description_hi || `Explore free ${category.name} AI photo and video prompts. Browse examples, open individual prompt pages, and copy prompts to create your own AI images and videos.`, `Browse ${category.name} prompts on AI Artist Craft.`);
    const itemList = prompts.map((prompt, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: prompt.title,
      url: `https://aiartistcraft.com${promptPath(prompt)}`
    }));
    const schema = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: title,
      description,
      url: `https://aiartistcraft.com${canonical}`,
      isPartOf: { "@type": "WebSite", name: "AI Artist Craft", url: "https://aiartistcraft.com/" },
      mainEntity: { "@type": "ItemList", numberOfItems: itemList.length, itemListElement: itemList }
    };
    const cards = prompts.map(prompt => {
      const url = `https://aiartistcraft.com${promptPath(prompt)}`;
      const summary = makeDescription(prompt.about_text || prompt.prompt_en, `${prompt.title} AI prompt`, 170);
      const image = prompt.thumbnail_url || prompt.image_url;
      return `<article><a href="${escapeHtml(url)}">${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(prompt.title)}" loading="lazy">` : ""}<h2>${escapeHtml(prompt.title)}</h2><p>${escapeHtml(summary)}</p></a></article>`;
    }).join("");
    const g = getCategoryGuide(category.name);
    const guideHtml = `<section class="cat-guide-box" id="categoryGuideBox" aria-label="Category prompting guide"><div class="cat-guide-grid"><div class="cat-guide-col"><span class="cat-guide-badge">ENGLISH GUIDE</span><h2>${escapeHtml(g.enTitle)}</h2><p>${escapeHtml(g.enIntro)}</p><p class="cat-guide-specs"><strong>Best Ratio:</strong> ${escapeHtml(g.ratio)} · <strong>Lighting:</strong> ${escapeHtml(g.lighting)}</p><ul>${g.enTips.map(t => `<li>${escapeHtml(t)}</li>`).join("")}</ul></div><div class="cat-guide-col"><span class="cat-guide-badge">हिन्दी गाइड</span><h2>${escapeHtml(g.hiTitle)}</h2><p>${escapeHtml(g.hiIntro)}</p><ul>${g.hiTips.map(t => `<li>${escapeHtml(t)}</li>`).join("")}</ul><a class="cat-guide-link" href="/guides">Read all 10 English &amp; Hindi AI Editing Guides →</a></div></div></section>`;
    const fallbackHtml = `<main><h1>${escapeHtml(category.name)} AI Prompts</h1><p>${escapeHtml(description)}</p>${guideHtml}<section>${cards}</section></main>`;
    const visibleCardsHtml = renderPromptListHtml(prompts.slice(0, 24));
    const stateText = prompts.length ? `Showing 1–${Math.min(24, prompts.length)} of ${prompts.length} prompts` : "No published prompts are linked to this category yet.";
    return await serveSeoPage(context, "/category.html", { title, description, canonical: `https://aiartistcraft.com${canonical}`, type: "website", robots: prompts.length ? undefined : "noindex,follow", schema, schemaId: "categorySchema" }, { fallbackHtml, categoryGuideHtml: guideHtml, categoryHeading: category.name, categoryDesc: description, categoryCardsHtml: visibleCardsHtml, categoryStateText: stateText });
  } catch (error) {
    console.error("Category SEO route failed", error);
    return temporaryError();
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
