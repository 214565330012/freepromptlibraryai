import { fetchRows, makeDescription, notFound, parseIdFromSlug, plainText, redirectToCanonical, sapuaPath, serveSeoPage, temporaryError } from "../_shared/seo.js";

export async function onRequestGet(context) {
  try {
    const parsed = parseIdFromSlug(context.params.slug);
    if (!parsed) return notFound();
    const rows = await fetchRows("sapua_items", `select=id,title,description,image_url,video_url,thumbnail_url,about_text,prompt_text,prompt_text_2,content_sections,updated_at,is_published,seo_title_en,seo_title_hi,seo_description_en,seo_description_hi,seo_search_phrases&id=eq.${encodeURIComponent(parsed.id)}&is_published=eq.true&limit=1`);
    const item = rows[0];
    if (!item) return notFound();
    const canonical = sapuaPath(item);
    if (canonical !== new URL(context.request.url).pathname) return redirectToCanonical(context, canonical);
    const summary = item.description || item.about_text || `Watch the ${item.title} Sapua video example, download the character reference photo, and copy the video-generation prompt.`;
    const description = makeDescription(item.seo_description_en || item.seo_description_hi || summary, `Explore the ${item.title} Sapua video prompt. Watch the example, download the character reference photo, and copy the prompt for AI video creation.`);
    const title = item.seo_title_en || item.seo_title_hi || `${item.title} | Free Sapua Video Prompt Copy-Paste | AI Artist Craft`;
    const image = item.thumbnail_url || item.image_url || "";
    const schema = {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: item.title,
      headline: item.title,
      description,
      url: `https://aiartistcraft.com${canonical}`,
      inLanguage: "en",
      genre: "Sapua AI video prompt",
      isAccessibleForFree: true,
      author: { "@type": "Person", name: "Dabhi Bharat", url: "https://aiartistcraft.com/page?slug=about" },
      publisher: { "@type": "Organization", name: "AI Artist Craft", url: "https://aiartistcraft.com/" },
      ...(image ? { image } : {}),
      ...(item.updated_at ? { dateModified: item.updated_at } : {})
    };
    const fallbackHtml = `<main><h1>${escapeHtml(item.title)}</h1><p>${escapeHtml(description)}</p>${item.about_text ? `<p>${escapeHtml(plainText(item.about_text))}</p>` : ""}${item.prompt_text ? `<pre>${escapeHtml(item.prompt_text)}</pre>` : ""}${item.prompt_text_2 ? `<h2>Part / Clip 2 Prompt</h2><pre>${escapeHtml(item.prompt_text_2)}</pre>` : ""}${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.title)} Sapua character reference" loading="lazy">` : ""}<nav><a href="/">Home</a> <a href="/sapua">Sapua Video Prompts</a> <a href="/guides/sapua-google-flow-video-tutorial">Sapua Google Flow Guide</a></nav></main>`;
    let relatedSapua = [];
    try {
      const allSapua = await fetchRows("sapua_items", "select=id,title,thumbnail_url,image_url&is_published=eq.true&order=sort_order.asc,id.asc&limit=20");
      relatedSapua = (allSapua || []).filter(entry => String(entry.id) !== String(item.id)).slice(0, 4);
    } catch (_) {
      relatedSapua = [];
    }
    return await serveSeoPage(context, "/sapua.html", { title, description, canonical: `https://aiartistcraft.com${canonical}`, image, type: "article", schema, schemaId: "sapuaSchema" }, {
      sapuaDetail: {
        title: item.title,
        description: item.description,
        image,
        about: item.about_text || item.description || "",
        prompt: item.prompt_text || "",
        prompt2: item.prompt_text_2 || "",
        sections: Array.isArray(item.content_sections) ? item.content_sections : [],
        related: relatedSapua
      },
      fallbackHtml
    });
  } catch (error) {
    console.error("Sapua prompt SEO route failed", error);
    return temporaryError();
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
