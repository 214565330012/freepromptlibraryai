(() => {
  'use strict';

  // Native browser lazy loading defers off-screen images until the reader scrolls near them.
  // Keep explicitly eager/critical images eager (e.g. a detail-page hero image or chosen upload preview).
  const prepareImage = (image) => {
    if (!(image instanceof HTMLImageElement)) return;
    const explicitlyEager = image.loading === 'eager' || image.dataset.loadPriority === 'high';
    if (!explicitlyEager) image.loading = 'lazy';
    image.decoding = 'async';
  };

  const prepareTree = (node) => {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return;
    if (node instanceof HTMLImageElement) prepareImage(node);
    node.querySelectorAll?.('img').forEach(prepareImage);
  };

  // Run before page-specific scripts and cover images added later by cards, sections and admin views.
  if (document.documentElement) {
    document.querySelectorAll('img').forEach(prepareImage);
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach(prepareTree);
      });
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
