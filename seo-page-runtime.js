/* Reads Admin-managed SEO fields for static site pages. Search phrases remain private planning notes. */
(() => {
  'use strict';
  const client = window.supabaseClient || null;
  if (!client) return;
  const url = new URL(location.href);
  const path = url.pathname.replace(/\.html$/i, '').replace(/\/$/, '') || '/';
  let pageKey = '';
  if (path === '/' || path === '/index') pageKey = 'home';
  else if (path === '/all-prompts') {
    const view = (url.searchParams.get('view') || 'photo').toLowerCase();
    pageKey = view === 'celebration' ? 'celebration_prompts' : 'photo_prompts';
  } else if (path === '/sapua' && !url.searchParams.has('id')) pageKey = 'sapua_collection';
  else if (path === '/story') pageKey = 'story';
  else if (path === '/category' && !url.searchParams.has('id') && !url.searchParams.has('slug')) pageKey = 'category_directory';
  if (!pageKey) return;

  const normalizeCanonicalPath = rawPath => {
    const fallback = `${path}${url.search}`;
    const candidate = String(rawPath || fallback).trim() || fallback;
    try {
      const parsed = new URL(candidate, location.origin);
      let cleanPath = parsed.pathname.replace(/\.html$/i, '').replace(/\/+$/, '') || '/';
      if (cleanPath === '/index') cleanPath = '/';
      const view = (parsed.searchParams.get('view') || '').toLowerCase();
      if (cleanPath === '/all-prompts' && (view === 'photo' || view === 'all')) {
        parsed.searchParams.delete('view');
      }
      const query = parsed.searchParams.toString();
      return `${cleanPath}${query ? `?${query}` : ''}`;
    } catch {
      return fallback;
    }
  };

  const setMeta = (selector, attrs, content) => {
    if (!content) return;
    let node = document.head.querySelector(selector);
    if (!node) {
      node = document.createElement('meta');
      Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
      document.head.appendChild(node);
    }
    if (node.getAttribute('content') !== content) node.setAttribute('content', content);
  };
  const apply = row => {
    const title = String(row.seo_title_en || row.seo_title_hi || '').trim();
    const description = String(row.seo_description_en || row.seo_description_hi || '').trim();
    const canonicalPath = normalizeCanonicalPath(row.page_path);
    const canonicalUrl = `${location.origin}${canonicalPath}`;
    if (title && document.title !== title) document.title = title;
    if (description) setMeta('meta[name="description"]', { name: 'description' }, description);
    if (title) {
      setMeta('meta[property="og:title"]', { property: 'og:title' }, title);
      setMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, title);
    }
    if (description) {
      setMeta('meta[property="og:description"]', { property: 'og:description' }, description);
      setMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, description);
    }
    setMeta('meta[property="og:type"]', { property: 'og:type' }, 'website');
    setMeta('meta[property="og:site_name"]', { property: 'og:site_name' }, 'AI Artist Craft');
    setMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
    setMeta('meta[name="twitter:card"]', { name: 'twitter:card' }, 'summary_large_image');
    const canonical = document.head.querySelector('link[rel="canonical"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'canonical' }));
    if (canonical.href !== canonicalUrl) canonical.href = canonicalUrl;
  };

  client.from('site_page_seo').select('page_key,page_path,seo_title_en,seo_title_hi,seo_description_en,seo_description_hi')
    .eq('page_key', pageKey).maybeSingle()
    .then(({ data, error }) => {
      if (error || !data) return;
      window.FPL_ACTIVE_PAGE_SEO = data;
      apply(data);
      const head = document.head;
      if ('MutationObserver' in window) {
        new MutationObserver(() => apply(data)).observe(head, { subtree: true, childList: true, attributes: true, attributeFilter: ['content', 'href'] });
      }
    })
    .catch(error => console.warn('Admin-managed page SEO could not be loaded.', error));
})();
