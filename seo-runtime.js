/* Technical SEO metadata only. Does not alter visible page layout or content. */
(() => {
  'use strict';
  const origin = 'https://aiartistcraft.com';
  const url = new URL(location.href);
  const allowed = new URLSearchParams();
  ['id', 'slug', 'view'].forEach(key => {
    const value = url.searchParams.get(key);
    if (value) allowed.set(key, value);
  });
  const canonical = origin + url.pathname + (allowed.toString() ? `?${allowed.toString()}` : '');
  let canonicalNode = document.querySelector('link[rel="canonical"]');
  if (!canonicalNode) {
    canonicalNode = document.createElement('link');
    canonicalNode.rel = 'canonical';
    document.head.appendChild(canonicalNode);
  }
  canonicalNode.href = canonical;

  const ensureMeta = (selector, attrs) => {
    let node = document.querySelector(selector);
    if (!node) {
      node = document.createElement('meta');
      Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
      document.head.appendChild(node);
    }
    return node;
  };
  const ogTitle = ensureMeta('meta[property="og:title"]', { property: 'og:title' });
  const ogDescription = ensureMeta('meta[property="og:description"]', { property: 'og:description' });
  const ogUrl = ensureMeta('meta[property="og:url"]', { property: 'og:url' });
  ensureMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' });
  const twitterCard = ensureMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
  const twitterTitle = ensureMeta('meta[name="twitter:title"]', { name: 'twitter:title' });
  const twitterDescription = ensureMeta('meta[name="twitter:description"]', { name: 'twitter:description' });

  const sync = () => {
    const title = document.title || 'AI Artist Craft';
    const description = document.querySelector('meta[name="description"]')?.content || 'Explore AI photo editing prompts and video generation prompts on AI Artist Craft.';
    ogTitle.content = title;
    ogDescription.content = description;
    ogUrl.content = canonical;
    twitterTitle.content = title;
    twitterDescription.content = description;
  };
  sync();
  const titleNode = document.querySelector('title');
  if (titleNode && 'MutationObserver' in window) new MutationObserver(sync).observe(titleNode, { childList: true, subtree: true, characterData: true });
  const descriptionNode = document.querySelector('meta[name="description"]');
  if (descriptionNode && 'MutationObserver' in window) new MutationObserver(sync).observe(descriptionNode, { attributes: true, attributeFilter: ['content'] });
})();
