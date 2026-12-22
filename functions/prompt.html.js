import { fetchRows, makeDescription, notFound, promptPath, serveSeoPage, temporaryError } from "./_shared/seo.js";

// Keep the original prompt detail URL working and render the selected prompt directly.
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = url.searchParams.get("id");
  if (!id || !/^\\d+$/.test(id.trim())) {
    return Response.redirect(new URL("/all-prompts.html", url.origin), 301);
  }
  try {
    const rows = await fetchRows("prompts", `select=*&id=eq.${encodeURIComponent(id.trim())}&status=eq.published&limit=1`);
    const item = rows[0];
    if (!item) return notFound();
    const canonical = promptPath(item);
    const isVideo = String(item.type || "").toLowerCase().includes("video");
    const summary = item.about_text || item.thumbnail_about_text || item.content_text || item.prompt_en;
    const description = makeDescription(item.seo_description_en || item.seo_description_hi || summary, isVideo
      ? `Explore the ${item.title} AI video generation prompt and copy it for your creative workflow on AI Artist Craft.`
      : `Explore the ${item.title} AI photo editing prompt and copy it for Gemini, ChatGPT and other AI image tools on AI Artist Craft.`);
    const title = item.seo_title_en || item.seo_title_hi || `${item.title} | Free AI ${isVideo ? "Video" : "Photo Editing"} Prompt | AI Artist Craft`;
    const image = item.thumbnail_url || item.image_url || "";
    const schema = {
      "@context": "https://schema.org", "@type": "CreativeWork",
      name: item.title, headline: item.title, description,
      url: `https://aiartistcraft.com${canonical}`, inLanguage: "en",
      genre: item.category || (isVideo ? "AI video prompt" : "AI photo prompt"),
      isAccessibleForFree: true,
      ...(image ? { image } : {}),
      ...(item.updated_at ? { dateModified: item.updated_at } : {})
    };
    return await serveSeoPage(context, "/prompt.html",
      { title, description, canonical: `https://aiartistcraft.com${canonical}`, image, type: "article", schema, schemaId: "promptSchema" },
      { promptDetail: item });
  } catch (error) {
    console.error("Prompt detail page failed", error);
    return temporaryError();
  }
}
