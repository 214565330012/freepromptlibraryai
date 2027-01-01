(() => {
  'use strict';

  // Lag-free lazy image loader for homepage, prompt detail, category, Sapua & Admin.
  // Images with data-fpl-src stay unloaded until ~200px before entering viewport.
  const selector = 'img[data-fpl-src]';
  let observer = null;

  function markNativeLazy(image) {
    if (!(image instanceof HTMLImageElement) || image.dataset.fplNative === '1') return;
    if (image.getAttribute('loading') === 'eager' || image.dataset.loadPriority === 'high' || image.dataset.fplEager === 'true') {
      image.dataset.fplNative = '1';
      return;
    }
    image.dataset.fplNative = '1';
    image.loading = 'lazy';
    image.decoding = 'async';
  }

  function loadImage(image) {
    if (!(image instanceof HTMLImageElement)) return;
    const source = image.getAttribute('data-fpl-src');
    if (!source) return;
    image.loading = 'lazy';
    image.decoding = 'async';
    if (!image.fetchPriority) image.fetchPriority = 'low';
    image.classList.add('fpl-image-loading');
    const done = () => {
      image.classList.remove('fpl-image-loading');
      image.classList.add('fpl-image-ready');
    };
    image.addEventListener('load', done, { once: true });
    image.addEventListener('error', () => {
      image.classList.remove('fpl-image-loading');
      image.dataset.fplLoadError = 'true';
    }, { once: true });
    image.removeAttribute('data-fpl-src');
    image.src = source;
    image.dataset.fplLoaded = 'true';
    if (image.complete && image.naturalWidth > 0) done();
  }

  function observeImage(image) {
    if (!(image instanceof HTMLImageElement) || image.dataset.fplObserved === 'true') return;
    const source = image.getAttribute('data-fpl-src');
    if (!source) return;
    const explicitlyEager = image.dataset.fplEager === 'true'
      || image.getAttribute('loading') === 'eager'
      || image.dataset.loadPriority === 'high';
    image.dataset.fplObserved = 'true';
    image.decoding = 'async';
    image.fetchPriority = explicitlyEager ? 'high' : 'low';
    if (explicitlyEager || !observer) {
      loadImage(image);
      return;
    }
    image.loading = 'lazy';
    observer.observe(image);
  }

  function scan(root = document) {
    if (!root) return;
    if (root instanceof HTMLImageElement) {
      if (root.hasAttribute('data-fpl-src')) observeImage(root);
      else markNativeLazy(root);
      return;
    }
    if (root.querySelectorAll) {
      root.querySelectorAll(selector).forEach(observeImage);
      root.querySelectorAll('img:not([data-fpl-src])').forEach(markNativeLazy);
    }
  }

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        loadImage(entry.target);
      }
    }, { root: null, rootMargin: '200px 0px', threshold: 0.01 });
  }

  scan(document);

  // Lightweight MutationObserver: only scans added nodes that are/contain <img>.
  if ('MutationObserver' in window && document.documentElement) {
    const mutationObserver = new MutationObserver((mutations) => {
      for (let m = 0; m < mutations.length; m++) {
        const added = mutations[m].addedNodes;
        for (let i = 0; i < added.length; i++) {
          const node = added[i];
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          if (node.tagName === 'IMG') {
            scan(node);
          } else if (node.firstElementChild && node.querySelector && node.querySelector('img')) {
            scan(node);
          }
        }
      }
    });
    mutationObserver.observe(document.documentElement, { childList: true, subtree: true });
  }

  window.FPLLazyLoad = { scan, observe: observeImage };
})();
