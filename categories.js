(() => {
  'use strict';
  const client = window.supabaseClient;
  const utils = window.FPLCategoryUtils;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button = document.getElementById('categoryNavButton');
  const menu = document.getElementById('categoryNavMenu');
  if (!button || !menu) return;

  const closeMenu = () => {
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  };
  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    const opening = menu.hidden;
    menu.hidden = !opening;
    button.setAttribute('aria-expanded', String(opening));
  });
  menu.addEventListener('click', event => {
    const link = event.target.closest('a[data-category-id]');
    if (link) closeMenu();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.category-nav-wrap')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) {
      closeMenu();
      button.focus();
    }
  });

  (async () => {
    try {
      if (!client || !utils) throw new Error('Category service unavailable');
      const [categoryResult, promptResult] = await Promise.all([
        client.from('prompt_categories')
          .select('id,name,is_published,sort_order')
          .eq('is_published', true)
          .order('sort_order', { ascending: true })
          .order('name', { ascending: true }),
        client.from('prompts').select('id,category,status').eq('status', 'published')
      ]);
      if (categoryResult.error) throw categoryResult.error;
      if (promptResult.error) throw promptResult.error;
      const categories = categoryResult.data || [];
      const prompts = promptResult.data || [];
      const publishedPromptIds = new Set(prompts.map(p => String(p.id)));
      const promptById = new Map(prompts.map(p => [String(p.id), p]));
      const categoryIds = categories.map(c => c.id).filter(id => id !== null && id !== undefined);
      let links = [];
      if (categoryIds.length) {
        const result = await client.from('prompt_category_items')
          .select('category_id,prompt_id')
          .in('category_id', categoryIds);
        if (result.error) {
          console.warn('Category assignment table unavailable; using prompt.category fallback.', result.error);
        } else {
          links = result.data || [];
        }
      }
      const linkedPublished = new Map();
      links.forEach(link => {
        const categoryId = String(link.category_id);
        const promptId = String(link.prompt_id);
        if (!publishedPromptIds.has(promptId)) return;
        if (!linkedPublished.has(categoryId)) linkedPublished.set(categoryId, new Set());
        linkedPublished.get(categoryId).add(promptId);
      });
      const usable = categories.filter(category => {
        const linked = linkedPublished.get(String(category.id));
        return !!(linked && linked.size) || prompts.some(prompt => utils.sameCategory(prompt, category.name));
      });
      if (!usable.length) {
        menu.innerHTML = '<span class="category-nav-loading">No categories with published prompt cards yet.</span>';
        return;
      }
      menu.innerHTML = usable.map(category => {
        const href = `category.html?id=${encodeURIComponent(category.id)}&slug=${encodeURIComponent(utils.slugify(category.name))}`;
        return `<a data-category-id="${esc(category.id)}" href="${href}">${esc(category.name)}</a>`;
      }).join('');
    } catch (error) {
      menu.innerHTML = '<span class="category-nav-loading">Categories are temporarily unavailable. Please refresh.</span>';
      console.warn('Could not load categories', error);
    }
  })();
})();
