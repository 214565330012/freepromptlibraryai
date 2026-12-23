import { fetchRows, notFound, promptPath, temporaryError } from "./_shared/seo.js";

// Keep the original prompt detail URL working and render the selected prompt directly.
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = url.searchParams.get("id");
  if (!id || !/^\d+$/.test(id.trim())) {
    return Response.redirect(new URL("/all-prompts", url.origin), 301);
  }
  try {
    const rows = await fetchRows("prompts", `select=*&id=eq.${encodeURIComponent(id.trim())}&status=eq.published&limit=1`);
    const item = rows[0];
    if (!item) return notFound();
    const canonical = promptPath(item);
    return Response.redirect(new URL(canonical, url.origin), 301);
  } catch (error) {
    console.error("Prompt detail page failed", error);
    return temporaryError();
  }
}
