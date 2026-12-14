(() => {
  'use strict';
  const client = window.supabaseClient, utils = window.FPLCategoryUtils;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button = document.getElementById('categoryNavButton'), menu = document.getElementById('categoryNavMenu');
  if (!button || !menu) return;
  button.addEventListener('click', () => { const open = menu.hidden; menu.hidden = !open; button.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('click', event => { if (!event.target.closest('.category-nav-wrap')) { menu.hidden = true; button.setAttribute('aria-expanded','false'); } });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.hidden) { menu.hidden = true; button.setAttribute('aria-expanded','false'); button.focus(); } });
  (async () => {
    try {
      if (!client) throw new Error('Supabase unavailable');
      const [{data: categories,error},{data: prompts,error: promptError}] = await Promise.all([
        client.from('prompt_categories').select('id,name,is_published,sort_order').eq('is_published',true).order('sort_order').order('name'),
        client.from('prompts').select('id,category').eq('status','published')
      ]);
      if (error) throw error;
      if (promptError) throw promptError;
      const rows = categories || [], publishedPrompts = prompts || [];
      const ids = rows.map(item => item.id).filter(value => value !== null && value !== undefined);
      let linkedIds = new Set();
      if (ids.length) {
        const {data: links,error: linkError} = await client.from('prompt_category_items').select('category_id').in('category_id', ids);
        if (linkError) console.warn('Category links unavailable; using prompt category text fallback.', linkError);
        linkedIds = new Set((links || []).map(link => String(link.category_id)));
      }
      const usable = rows.filter(category => linkedIds.has(String(category.id)) || publishedPrompts.some(prompt => utils.sameCategory(prompt, category.name)));
      menu.innerHTML = usable.length ? usable.map(item => `<a href="/category.html?slug=${encodeURIComponent(utils.slugify(item.name))}">${esc(item.name)}</a>`).join('') : '<span class="category-nav-loading">No categories with assigned prompt cards yet.</span>';
    } catch (error) {
      menu.innerHTML = '<span class="category-nav-loading">Categories are temporarily unavailable.</span>';
      console.warn('Could not load categories', error);
    }
  })();
})();
