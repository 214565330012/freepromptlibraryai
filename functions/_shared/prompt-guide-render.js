function htmlEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

export function hasPromptGuide(article) {
  if (!article || typeof article !== "object") return false;
  return Boolean(
    String(article.intro_en || "").trim() &&
    ((Array.isArray(article.steps) && article.steps.length) || (Array.isArray(article.faq) && article.faq.length))
  );
}

export function renderPromptGuideHtml(article, item) {
  if (!hasPromptGuide(article)) return "";
  const title = String(item?.title || "This Prompt").trim();
  const introEn = String(article.intro_en || "").trim();
  const introHi = String(article.intro_hi || "").trim();
  const steps = Array.isArray(article.steps) ? article.steps.map(s => String(s || "").trim()).filter(Boolean) : [];
  const ideas = Array.isArray(article.ideas) ? article.ideas.map(s => String(s || "").trim()).filter(Boolean) : [];
  const faq = Array.isArray(article.faq) ? article.faq.filter(f => f && String(f.q || "").trim() && String(f.a || "").trim()) : [];

  const introCard = introEn ? `<article class="pg-glass-card pg-intro">
      <span class="pg-badge">01 · Introduction</span>
      <h2>About “${htmlEscape(title)}”</h2>
      <p>${htmlEscape(introEn)}</p>
      ${introHi ? `<p class="pg-hi-note" lang="hi">${htmlEscape(introHi)}</p>` : ""}
    </article>` : "";

  const stepsCard = steps.length ? `<article class="pg-glass-card pg-steps">
      <span class="pg-badge">02 · Step-by-Step Guide</span>
      <h2>How to Create This Photo in Gemini &amp; ChatGPT</h2>
      <ol class="pg-step-list">${steps.map((s, i) => `<li><span class="pg-step-num">${i + 1}</span><span>${htmlEscape(s)}</span></li>`).join("")}</ol>
      <p class="pg-guide-cta"><a href="/guides/gemini-photo-editing-guide">Read the full Gemini Photo Editing Guide (EN &amp; हिन्दी) →</a></p>
    </article>` : "";

  const ideasCard = ideas.length ? `<article class="pg-glass-card pg-ideas">
      <span class="pg-badge">03 · Customization</span>
      <h2>Editing Ideas &amp; Pro Tips</h2>
      <ul class="pg-idea-list">${ideas.map(idea => `<li>${htmlEscape(idea)}</li>`).join("")}</ul>
    </article>` : "";

  const faqCard = faq.length ? `<article class="pg-glass-card pg-faq">
      <span class="pg-badge">04 · FAQ</span>
      <h2>Frequently Asked Questions</h2>
      <div class="pg-faq-list">${faq.map((f, i) => `<details class="pg-faq-item"${i === 0 ? " open" : ""}><summary>${htmlEscape(f.q)}</summary><p>${htmlEscape(f.a)}</p></details>`).join("")}</div>
    </article>` : "";

  return `<section class="pg-article-wrap" id="promptGuideArticle" aria-label="Prompt guide and FAQ">${introCard}${stepsCard}${ideasCard}${faqCard}</section>`;
}

export function buildFaqSchema(article) {
  const faq = Array.isArray(article?.faq) ? article.faq.filter(f => f && String(f.q || "").trim() && String(f.a || "").trim()) : [];
  if (!faq.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map(f => ({
      "@type": "Question",
      name: String(f.q).trim(),
      acceptedAnswer: { "@type": "Answer", text: String(f.a).trim() }
    }))
  };
}
