import { fetchRows, notFound, promptPath, redirectToCanonical, temporaryError } from "./_shared/seo.js";

// Keep legacy links working, but send them to the server-rendered canonical prompt URL.
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = url.searchParams.get("id");
  if (id && /^\\d+$/.test(id.trim())) {
    try {
      const rows = await fetchRows("prompts", `select=id,title,type,status&id=eq.${encodeURIComponent(id.trim())}&status=eq.published&limit=1`);
      const item = rows[0];
      if (!item) return notFound();
      return redirectToCanonical(context, promptPath(item));
    } catch (error) {
      console.error("Legacy prompt redirect failed", error);
      return temporaryError();
    }
  }
  return Response.redirect(new URL("/all-prompts.html", url.origin), 301);
}
