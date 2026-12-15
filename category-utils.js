(() => {
  'use strict';
  const norm = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const slugify = value => norm(value).replace(/\s+/g, '-') || 'prompt';
  const promptPath = prompt => {
    const section = norm(prompt?.type || prompt?.prompt_type || 'photo').includes('video') ? 'video-prompts' : 'photo-prompts';
    return `/${section}/${slugify(prompt?.title)}-${encodeURIComponent(prompt?.id)}`;
  };
  const categoryPath = category => `/categories/${slugify(category?.name)}-${encodeURIComponent(category?.id)}`;
  const sapuaPath = item => `/sapua-prompts/${slugify(item?.title)}-${encodeURIComponent(item?.id)}`;
  const sameCategory = (prompt, categoryName) => {
    const p = norm(prompt?.category), c = norm(categoryName);
    return !!p && !!c && (p === c || p === c.replace(/ prompt$/, '') || c === p.replace(/ prompt$/, ''));
  };
  const isPhoto = prompt => {
    const type = norm(prompt.type || prompt.prompt_type || 'photo');
    return type === 'photo' || type === 'image' || type === 'photo prompt' || type.startsWith('photo ');
  };
  const isCelebrationCategory = name => {
    const value = norm(name);
    return ['birthday', 'wedding', 'festival', 'engagement', 'mehendi'].some(term => (` ${value} `).includes(` ${term} `));
  };
  window.FPLCategoryUtils = { norm, slugify, promptPath, categoryPath, sapuaPath, sameCategory, isPhoto, isCelebrationCategory };
})();
