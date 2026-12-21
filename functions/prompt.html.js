// Handle the legacy prompt detail endpoint without affecting ID-based previews.
// /prompt.html?id=123 continues to serve prompt.html.
// Bare /prompt.html is a collection entry point, not a prompt detail page.
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = url.searchParams.get("id");

  if (id && id.trim()) {
    return context.next();
  }

  return Response.redirect(new URL("/all-prompts.html", url.origin), 301);
}
