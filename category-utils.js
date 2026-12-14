(() => {
  'use strict';
  const norm = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const slugify = value => norm(value).replace(/\s+/g, '-');
  const sameCategory = (prompt, categoryName) => norm(prompt?.category) === norm(categoryName);
  const isPhoto = prompt => {
    const type = norm(prompt.type || prompt.prompt_type || 'photo');
    return type === 'photo' || type === 'image' || type === 'photo prompt' || type.startsWith('photo ');
  };
  const isCelebrationCategory = name => {
    const value = norm(name);
    return ['birthday', 'wedding', 'festival', 'engagement', 'mehendi'].some(term => (` ${value} `).includes(` ${term} `));
  };
  window.FPLCategoryUtils = { norm, slugify, sameCategory, isPhoto, isCelebrationCategory };
})();
