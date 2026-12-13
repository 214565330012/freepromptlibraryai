(() => {
  'use strict';

  // Images with data-fpl-src do not request their file until they approach the viewport.
  // This is shared by the homepage, prompt detail, Sapua, and Admin pages.
  const selector = 'img[data-fpl-src]';
  let observer = null;

  function loadImage(image) {
    if (!(image instanceof HTMLImageElement)) return;
    const source = image.getAttribute('data-fpl-src');
    if (!source) return;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.fetchPriority = 'low';
    image.classList.add('fpl-image-loading');
    image.addEventListener('load', async () => {
      try { if (image.decode) await image.decode(); } catch (_) {}
      image.classList.remove('fpl-image-loading');
      image.classList.add('fpl-image-ready');
    }, { once: true });
    image.addEventListener('error', () => { image.classList.remove('fpl-image-loading'); image.dataset.fplLoadError = 'true'; }, { once: true });
    image.removeAttribute('data-fpl-src');
    image.src = source;
    image.dataset.fplLoaded = 'true';
    if (image.complete && image.naturalWidth > 0) { image.classList.remove('fpl-image-loading'); image.classList.add('fpl-image-ready'); }
  }

  function observeImage(image) {
    if (!(image instanceof HTMLImageElement) || image.dataset.fplObserved === 'true') return;
    const source = image.getAttribute('data-fpl-src');
    if (!source) return;
    const explicitlyEager = image.dataset.fplEager === 'true'
      || image.getAttribute('loading') === 'eager'
      || image.dataset.loadPriority === 'high';
    image.dataset.fplObserved = 'true';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.fetchPriority = explicitlyEager ? 'high' : 'low';
    if (explicitlyEager || !observer) {
      loadImage(image);
      return;
    }
    observer.observe(image);
  }

  function scan(root = document) {
    if (!root) return;
    if (root instanceof HTMLImageElement) observeImage(root);
    if (root.querySelectorAll) root.querySelectorAll(selector).forEach(observeImage);
  }

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        loadImage(entry.target);
      });
    }, { root: null, rootMargin: '320px 0px', threshold: 0.01 });
  }

  // Mark ordinary static images as browser-lazy too. Critical hero/detail images
  // explicitly using loading="eager" remain eager.
  document.querySelectorAll('img:not([data-fpl-src])').forEach((image) => {
    if (image.getAttribute('loading') !== 'eager' && image.dataset.loadPriority !== 'high') {
      image.loading = 'lazy';
      image.decoding = 'async';
    }
  });
  scan(document);

  // Observe image nodes added later by database renderers, pickers and Admin previews.
  const mutationObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        scan(node);
        if (node.querySelectorAll) {
          node.querySelectorAll('img:not([data-fpl-src])').forEach((image) => {
            if (image.getAttribute('loading') !== 'eager' && image.dataset.loadPriority !== 'high') {
              image.loading = 'lazy';
              image.decoding = 'async';
            }
          });
        }
      });
    });
  });
  if (document.documentElement) mutationObserver.observe(document.documentElement, { childList: true, subtree: true });

  window.FPLLazyLoad = { scan, observe: observeImage };
})();
