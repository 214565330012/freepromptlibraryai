// Preserve legacy prompt-detail links while sending only ID-less legacy paths to All Prompts.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.pathname === "/prompt.html" || url.pathname === "/prompt") {
    const id = url.searchParams.get("id");
    if (!id || !id.trim()) {
      return Response.redirect(new URL("/all-prompts.html", url.origin), 301);
    }
  }
  return context.next();
}
