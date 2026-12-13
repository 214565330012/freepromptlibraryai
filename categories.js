(() => {
  const client = window.supabaseClient;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const slugify = value => String(value || '').toLowerCase().trim().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const button = document.getElementById('categoryNavButton');
  const menu = document.getElementById('categoryNavMenu');
  if (button && menu) {
    button.addEventListener('click', () => {
      const open = menu.hidden;
      menu.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('.category-nav-wrap')) {
        menu.hidden = true;
        button.setAttribute('aria-expanded','false');
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !menu.hidden) {
        menu.hidden = true;
        button.setAttribute('aria-expanded','false');
        button.focus();
      }
    });
    (async () => {
      try {
        if (!client) throw new Error('Supabase unavailable');
        const {data,error} = await client.from('prompt_categories').select('name').eq('is_published',true).order('sort_order').order('name');
        if (error) throw error;
        menu.innerHTML = (data || []).map(item => `<a href="/category/${encodeURIComponent(slugify(item.name))}/">${esc(item.name)}</a>`).join('') || '<span class="category-nav-loading">No categories published yet.</span>';
      } catch (error) {
        menu.innerHTML = '<span class="category-nav-loading">Categories are temporarily unavailable.</span>';
        console.warn('Could not load categories',error);
      }
    })();
  }
})();
