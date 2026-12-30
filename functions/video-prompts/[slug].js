import { fetchRows, makeDescription, notFound, parseIdFromSlug, promptPath, redirectToCanonical, serveSeoPage, temporaryError } from "../_shared/seo.js";

export async function onRequestGet(context) {
  try {
    const parsed = parseIdFromSlug(context.params.slug);
    if (!parsed) return notFound();
    const rows = await fetchRows("prompts", `select=*&id=eq.${encodeURIComponent(parsed.id)}&status=eq.published&limit=1`);
    const item = rows[0];
    if (!item) return notFound();
    if (!String(item.type || "").toLowerCase().includes("video")) return redirectToCanonical(context, promptPath(item));
    const canonical = promptPath(item);
    if (canonical !== new URL(context.request.url).pathname) return redirectToCanonical(context, canonical);
    const summary = item.about_text || item.thumbnail_about_text || item.content_text || item.prompt_en;
    const description = makeDescription(item.seo_description_en || item.seo_description_hi || summary, `Explore the ${item.title} AI video generation prompt. Read the example and copy this free prompt for your AI video workflow on AI Artist Craft.`);
    const title = item.seo_title_en || item.seo_title_hi || `${item.title} | Free AI Video Prompt Copy-Paste | AI Artist Craft`;
    const image = item.thumbnail_url || item.image_url || "";
    const schema = {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: item.title,
      headline: item.title,
      description,
      url: `https://aiartistcraft.com${canonical}`,
      inLanguage: "en",
      genre: item.category || "AI video prompt",
      isAccessibleForFree: true,
      author: { "@type": "Person", name: "Dabhi Bharat", url: "https://aiartistcraft.com/page?slug=about" },
      publisher: { "@type": "Organization", name: "AI Artist Craft", url: "https://aiartistcraft.com/" },
      ...(image ? { image } : {}),
      ...(item.updated_at ? { dateModified: item.updated_at } : {})
    };
    const fallbackHtml = `<main><h1>${escapeHtml(item.title)}</h1><p>${escapeHtml(description)}</p><nav aria-label="Prompt links"><a href="/">Home</a> <a href="/sapua">Sapua Video Prompts</a> <a href="/all-prompts">All Photo Prompts</a> <a href="/category">Categories</a></nav></main>`;
    return await serveSeoPage(context, "/prompt.html", { title, description, canonical: `https://aiartistcraft.com${canonical}`, image, type: "article", schema, schemaId: "promptSchema" }, { promptDetail: item, fallbackHtml });
  } catch (error) {
    console.error("Video prompt SEO route failed", error);
    return temporaryError();
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
