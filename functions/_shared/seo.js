import { buildFaqSchema, hasPromptGuide, renderPromptGuideHtml } from "./prompt-guide-render.js";

const SUPABASE_URL = "https://poktxcaedrrhwfgbiosz.supabase.co";
const SUPABASE_KEY = "sb_publishable_4fKPJL2HrWg0-TI90Y2uLw_VyM5xtHn";
export const SITE_ORIGIN = "https://aiartistcraft.com";

export function slugify(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "prompt";
}

export function promptPath(item) {
  const type = String(item?.type || "photo").toLowerCase();
  const section = type.includes("video") ? "video-prompts" : "photo-prompts";
  return `/${section}/${slugify(item?.title)}-${encodeURIComponent(item?.id)}`;
}

export function categoryPath(category) {
  return `/categories/${slugify(category?.name)}-${encodeURIComponent(category?.id)}`;
}

export function sapuaPath(item) {
  return `/sapua-prompts/${slugify(item?.title)}-${encodeURIComponent(item?.id)}`;
}

export function plainText(value) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\*\*+/g, "")
    .replace(/\b(ENGLISH ABOUT|ENGLISH|HINDI ABOUT|HINDI)\s*:?\s*/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatRichTextHtml(value) {
  return htmlEscape(String(value ?? "").replace(/FreePromptLibraryAI/gi, "AI Artist Craft"))
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\r?\n/g, "<br>");
}

export function makeDescription(value, fallback, max = 155) {
  const source = plainText(value) || fallback;
  if (source.length <= max) return source;
  const shortened = source.slice(0, max - 1);
  const lastSpace = shortened.lastIndexOf(" ");
  return `${(lastSpace > max * 0.65 ? shortened.slice(0, lastSpace) : shortened).trim()}…`;
}

export async function fetchRows(table, query) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: SUPABASE_KEY, Accept: "application/json" }
  });
  if (!response.ok) throw new Error(`Supabase ${table} request failed (${response.status})`);
  return response.json();
}

export async function getAsset(context, path) {
  if (!context.env?.ASSETS?.fetch) throw new Error("Cloudflare Pages ASSETS binding is unavailable.");
  const assetUrl = new URL(path, context.request.url);
  return context.env.ASSETS.fetch(assetUrl);
}

function htmlEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function regexEscape(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function setMeta(html, attribute, key, content) {
  const safeKey = regexEscape(key);
  const pattern = new RegExp(`<meta\\b(?=[^>]*\\b${attribute}\\s*=\\s*["']${safeKey}["'])[^>]*>`, "i");
  const tag = `<meta ${attribute}="${htmlEscape(key)}" content="${htmlEscape(content)}">`;
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<\/head>/i, `${tag}\n</head>`);
}

function setCanonical(html, canonical) {
  const tag = `<link rel="canonical" href="${htmlEscape(canonical)}">`;
  const pattern = /<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>/i;
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<\/head>/i, `${tag}\n</head>`);
}

function setTitle(html, title) {
  const tag = `<title>${htmlEscape(title)}</title>`;
  return /<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)
    ? html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, tag)
    : html.replace(/<\/head>/i, `${tag}\n</head>`);
}

function setSchema(html, schema, id = "seoSchema") {
  const json = JSON.stringify(schema).replace(/</g, "\\u003c");
  const tag = `<script type="application/ld+json" id="${id}">${json}</script>`;
  const pattern = new RegExp(`<script\\b(?=[^>]*\\bid=["']${regexEscape(id)}["'])[^>]*>[\\s\\S]*?<\\/script>`, "i");
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<\/head>/i, `${tag}\n</head>`);
}

export function applySeo(html, seo) {
  let output = setTitle(html, seo.title);
  output = setMeta(output, "name", "description", seo.description);
  output = setMeta(output, "name", "robots", seo.robots || "index,follow,max-image-preview:large");
  output = setMeta(output, "property", "og:type", seo.type || "website");
  output = setMeta(output, "property", "og:site_name", "AI Artist Craft");
  output = setMeta(output, "property", "og:title", seo.title);
  output = setMeta(output, "property", "og:description", seo.description);
  output = setMeta(output, "property", "og:url", seo.canonical);
  output = setMeta(output, "property", "og:image", seo.image || `${SITE_ORIGIN}/assets/pwa-icon-512-maskable.png`);
  output = setMeta(output, "name", "twitter:card", "summary_large_image");
  output = setMeta(output, "name", "twitter:title", seo.title);
  output = setMeta(output, "name", "twitter:description", seo.description);
  output = setMeta(output, "name", "twitter:image", seo.image || `${SITE_ORIGIN}/assets/pwa-icon-512-maskable.png`);
  output = setCanonical(output, seo.canonical);
  output = setSchema(output, seo.schema, seo.schemaId || "seoSchema");
  return output;
}


function setPromptElementContent(html, id, content) {
  const pattern = new RegExp('(<([a-z][\\w:-]*)\\b(?=[^>]*\\bid="' + regexEscape(id) + '")[^>]*>)[\\s\\S]*?(</\\2>)', "i");
  return html.replace(pattern, function (_match, open, _tag, close) { return open + content + close; });
}

function updatePromptTag(html, id, updater) {
  const pattern = new RegExp('<([a-z][\\w:-]*)\\b(?=[^>]*\\bid="' + regexEscape(id) + '")[^>]*>', "i");
  return html.replace(pattern, updater);
}

function setPromptHidden(html, id, hidden) {
  return updatePromptTag(html, id, function (tag) {
    if (hidden) return /\shidden(?:\s|=|>)/i.test(tag) ? tag : tag.replace(/>$/, " hidden>");
    return tag.replace(/\s+hidden(?:\s*=\s*(?:["'][^"']*["']|[^\s>]+))?/i, "");
  });
}

function setPromptAttr(html, id, name, value) {
  return updatePromptTag(html, id, function (tag) {
    const escaped = htmlEscape(value);
    const attr = new RegExp("\\s" + regexEscape(name) + "\\s*=\\s*(?:\"[^\"]*\"|'[^']*')", "i");
    return attr.test(tag) ? tag.replace(attr, " " + name + '="' + escaped + '"') : tag.replace(/>$/, " " + name + '="' + escaped + '">');
  });
}

function safePromptImage(value) {
  const valueString = String(value || "").trim();
  return /^https?:\/\//i.test(valueString) ? valueString : "";
}

function promptHydrationData(item) {
  const fields = [
    "id", "title", "title_hi", "type", "category", "aspect_ratio", "duration", "about", "about_text",
    "thumbnail_about_text", "content_text", "prompt_text", "prompt_en", "prompt_hi", "how_to_use", "show_how_to_use",
    "image_url", "thumbnail_url", "detail_image_width", "updated_at", "seo_title_en", "seo_title_hi",
    "seo_description_en", "seo_description_hi", "seo_article", "prompt_variants", "extra_sections", "content_blocks",
    "related_prompts", "related_prompt_ids"
  ];
  const data = {};
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(item, field)) data[field] = item[field];
  }
  return data;
}

function renderHomeCardHtml(prompt, newTag = false) {
  const title = String(prompt?.title || "Untitled Prompt");
  const summary = plainText(prompt?.content_text || prompt?.prompt_en || prompt?.about_text || "");
  const shortSummary = summary.slice(0, 175) + (summary.length > 175 ? "…" : "");
  const image = safePromptImage(prompt?.thumbnail_url || prompt?.image_url);
  return `<a class="prompt-card" href="${htmlEscape(promptPath(prompt))}" aria-label="Open ${htmlEscape(title)} prompt"><div class="card-image">${image ? `<img class="card-sample-image" src="${htmlEscape(image)}" alt="${htmlEscape(title)} thumbnail" width="640" height="360" loading="lazy" decoding="async">` : '<span class="card-image-placeholder" aria-hidden="true">✦</span>'}${newTag ? '<span class="new-tag">NEW</span>' : ""}</div><div class="card-body"><h3>${htmlEscape(title)}</h3><p>${htmlEscape(shortSummary)}</p><span class="get-prompt">Get Prompt →</span></div></a>`;
}

export function renderPromptListHtml(prompts, options = {}) {
  return (Array.isArray(prompts) ? prompts : []).map(item => renderHomeCardHtml(item, Boolean(options.newTag))).join("");
}

export function renderSapuaGridHtml(items, variant = "collection") {
  return (Array.isArray(items) ? items : []).map(item => {
    const title = String(item?.title || "Sapua Video Prompt");
    const image = safePromptImage(item?.thumbnail_url || item?.image_url);
    const href = htmlEscape(sapuaPath(item));
    if (variant === "home") {
      return `<a class="home-sapua-card" href="${href}"><div class="home-sapua-card-image">${image ? `<img src="${htmlEscape(image)}" alt="${htmlEscape(title)}" loading="lazy" decoding="async">` : '<span class="card-image-placeholder" aria-hidden="true">▶</span>'}</div><div class="home-sapua-card-body"><h3>${htmlEscape(title)}</h3><span class="home-sapua-get-prompt">Get Prompt →</span></div></a>`;
    }
    return `<a class="sapua-story-card" href="${href}">${image ? `<img src="${htmlEscape(image)}" alt="${htmlEscape(title)}" loading="lazy" decoding="async">` : ""}<div class="sapua-card-content"><h3>${htmlEscape(title)}</h3><span class="sapua-get-prompt">Get Prompt →</span></div></a>`;
  }).join("");
}

export function renderCategoryDirectoryHtml(entries) {
  return (Array.isArray(entries) ? entries : []).map(({ category, count }) =>
    `<a class="prompt-card category-directory-card" href="${htmlEscape(categoryPath(category))}"><div class="card-body"><h3>${htmlEscape(category.name)}</h3><p>${Number(count) || 0} published prompts</p><span class="get-prompt">Browse Category →</span></div></a>`
  ).join("");
}

export function setElementInnerHtmlById(html, id, content) {
  return setPromptElementContent(html, id, content);
}

function renderPromptDetailHtml(html, sourceItem) {
  const item = promptHydrationData(sourceItem);
  const title = String(item.title || "AI Prompt");
  const isVideo = String(item.type || "Photo").toLowerCase().includes("video");
  const thumbnail = safePromptImage(item.thumbnail_url || item.image_url);
  const sample = safePromptImage(item.image_url);
  const about = String(item.about_text || item.about || "").trim();
  const thumbnailAbout = String(item.thumbnail_about_text || "").trim();
  const prompt = String(item.content_text || item.prompt_text || item.prompt_en || item.prompt_hi || "").trim();
  const how = String(item.how_to_use || "Copy the prompt, open your preferred photo or video generator, add a reference image when required, and paste the prompt.");
  const tags = [item.type, item.category, item.aspect_ratio].filter(Boolean).map(function (value) {
    return "<span>" + htmlEscape(value) + "</span>";
  }).join("");
  const widthNumber = Number(item.detail_image_width);
  const width = Number.isFinite(widthNumber) ? Math.min(100, Math.max(50, widthNumber)) : 80;

  html = updatePromptTag(html, "detailContent", function (tag) {
    return tag.replace(/\s+hidden(?:\s*=\s*(?:["'][^"']*["']|[^\s>]+))?/i, "")
      .replace(/>$/, ' data-server-rendered="true" style="--prompt-detail-image-width:' + width + '%">');
  });
  html = setPromptElementContent(html, "detailKicker", isVideo ? "FREE AI VIDEO PROMPT" : "FREE AI PHOTO PROMPT");
  html = setPromptElementContent(html, "detailTitle", htmlEscape(title));
  html = setPromptElementContent(html, "crumbTitle", htmlEscape(title));
  html = setPromptElementContent(html, "detailTags", tags);
  const sameAbout = thumbnailAbout && about && thumbnailAbout.toLowerCase().replace(/\s+/g, " ") === about.toLowerCase().replace(/\s+/g, " ");
  const combinedAbout = about ? (thumbnailAbout && !sameAbout ? `${about}\n\n${thumbnailAbout}` : about) : thumbnailAbout;
  html = setPromptElementContent(html, "aboutContent", formatRichTextHtml(combinedAbout));
  html = setPromptElementContent(html, "thumbnailAboutContent", "");
  html = setPromptElementContent(html, "promptText", htmlEscape(prompt));
  html = setPromptElementContent(html, "howToUseContent", htmlEscape(how));
  const variantsHtml = (Array.isArray(item.prompt_variants) ? item.prompt_variants : []).map(function (variant) {
    const text = String(variant && variant.prompt_text || "").trim();
    if (!text) return "";
    const heading = variant.name || variant.format_key || "Additional prompt format";
    return '<article class="format-variant-card"><h3>' + htmlEscape(heading) + '</h3><pre class="format-variant-prompt-text">' + htmlEscape(text) + '</pre></article>';
  }).join("");
  if (variantsHtml) {
    html = setPromptElementContent(html, "formatVariants", variantsHtml);
    html = setPromptHidden(html, "formatVariants", false);
  }
  const extraHtml = (Array.isArray(item.extra_sections) ? item.extra_sections : []).map(function (section) {
    const heading = section && (section.heading || section.heading_en || section.heading_hi) || "More information";
    const content = section && (section.content || section.content_en || section.content_hi || section.paragraph_en || section.paragraph_hi) || "";
    const image = safePromptImage(section && section.image_url);
    return '<article class="extra-section-card"><h2>' + htmlEscape(heading) + '</h2>' +
      (image ? '<img src="' + htmlEscape(image) + '" alt="' + htmlEscape(section.image_alt || heading) + '" loading="lazy">' : "") +
      '<p>' + htmlEscape(content) + '</p></article>';
  }).join("");
  if (extraHtml) {
    html = setPromptElementContent(html, "extraSections", extraHtml);
    html = setPromptHidden(html, "extraSections", false);
  }
  const blocksHtml = (Array.isArray(item.content_blocks) ? item.content_blocks : []).map(function (block) {
    const isPrompt = String(block && block.type || "").toLowerCase() === "prompt";
    const heading = block && (block.title || block.heading) || (isPrompt ? "Additional prompt" : "More information");
    const content = isPrompt ? (block.prompt_text || "") : (block.content || block.text || "");
    const about = block && block.about_text || "";
    const image = safePromptImage(block && block.image_url);
    if (!String(content).trim() && !image) return "";
    return '<article class="content-block-card"><h2>' + htmlEscape(heading) + '</h2>' +
      (about ? '<p>' + htmlEscape(about) + '</p>' : "") +
      (image ? '<img src="' + htmlEscape(image) + '" alt="' + htmlEscape(block.image_alt || heading) + '" loading="lazy">' : "") +
      (isPrompt ? '<pre class="content-block-prompt-text">' + htmlEscape(content) + '</pre>' : '<p>' + htmlEscape(content) + '</p>') +
      '</article>';
  }).join("");
  if (blocksHtml) {
    html = setPromptElementContent(html, "contentBlocks", blocksHtml);
    html = setPromptHidden(html, "contentBlocks", false);
  }
  html = setPromptElementContent(html, "previewName", htmlEscape(title));
  html = setPromptElementContent(html, "previewCategory", htmlEscape(String(item.category || "").toUpperCase() + (isVideo ? " VIDEO PROMPT" : " PHOTO PROMPT")));
  html = setPromptHidden(html, "notFound", true);
  html = setPromptHidden(html, "detailThumbnailPanel", !thumbnail);
  html = setPromptHidden(html, "thumbnailAboutPanel", true);
  html = setPromptHidden(html, "mainImageAboutPanel", !combinedAbout);
  html = setPromptHidden(html, "relatedSection", true);

  if (item.show_how_to_use === false) {
    const howPanel = /<section\b(?=[^>]*\bclass=["'][^"']*\bhow-to-panel\b[^"']*["'])[^>]*>/i;
    html = html.replace(howPanel, function (tag) { return /\shidden(?:\s|=|>)/i.test(tag) ? tag : tag.replace(/>$/, " hidden>"); });
  }
  if (thumbnail) {
    html = setPromptAttr(html, "detailThumbnailImage", "src", thumbnail);
    html = setPromptAttr(html, "detailThumbnailImage", "alt", title + " AI prompt preview");
  }
  if (sample) {
    html = setPromptAttr(html, "sampleImage", "src", sample);
    html = setPromptAttr(html, "sampleImage", "alt", title + " AI prompt example");
    html = setPromptHidden(html, "sampleImage", false);
    html = setPromptHidden(html, "previewLabel", true);
    html = setPromptHidden(html, "previewIcon", true);
    html = setPromptHidden(html, "previewCategory", true);
    html = setPromptHidden(html, "previewName", true);
    html = setPromptHidden(html, "previewNote", true);
    html = updatePromptTag(html, "previewArt", function (tag) {
      return tag.replace(/class=(["'])([^"']*)\1/i, function (_match, quote, value) {
        return "class=" + quote + value + " has-sample-image" + quote;
      });
    });
  }

  // Populate the SSR Prompt Specifications box above About on every prompt page.
  const specWordCount = prompt ? prompt.split(/\s+/).filter(Boolean).length : 0;
  const specRatio = item.aspect_ratio || (isVideo ? "9:16 Vertical" : "4:5 Portrait");
  html = setPromptElementContent(html, "specType", isVideo ? "AI Video Prompt" : "AI Photo Editing Prompt");
  html = setPromptElementContent(html, "specCategory", htmlEscape(item.category || (isVideo ? "Video" : "Portrait")));
  html = setPromptElementContent(html, "specRatio", htmlEscape(specRatio));
  html = setPromptElementContent(html, "specTools", isVideo ? "Google Flow · Veo · AI Video Apps" : "Gemini · ChatGPT · AI Image Editors");
  html = setPromptElementContent(html, "specWordCount", specWordCount ? `${specWordCount} words` : "—");
  html = setPromptElementContent(html, "specPlatforms", isVideo ? "Instagram Reels · YouTube Shorts · Status" : "Instagram Feed · WhatsApp DP · Classic Print");
  if (isVideo && item.duration) {
    html = setPromptElementContent(html, "specDuration", htmlEscape(item.duration));
    html = setPromptHidden(html, "specDurationItem", false);
  }

  const json = JSON.stringify(item).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  if (hasPromptGuide(item.seo_article)) {
    const articleHtml = renderPromptGuideHtml(item.seo_article, item);
    if (!html.includes('id="promptGuideArticle"')) {
      html = html.replace('<section class="related-section"', articleHtml + '\n    <section class="related-section"');
    }
    const faqJson = buildFaqSchema(item.seo_article);
    if (faqJson) html = setSchema(html, faqJson, "faqSchema");
  }
  const script = '<script type="application/json" id="serverPromptData">' + json + '</script>';
  if (!html.includes('id="serverPromptData"')) {
    if (html.includes('<script src="detail.js')) html = html.replace('<script src="detail.js', script + '\n<script src="detail.js');
    else html = html.replace(/<\/body>/i, script + '\n</body>');
  }
  return html;
}

export async function serveSeoPage(context, assetPath, seo, options = {}) {
  const asset = await getAsset(context, assetPath);
  if (!asset.ok) return new Response("Page template not found.", { status: 500 });
  let html = applySeo(await asset.text(), seo);
  if (!/<base\b/i.test(html)) html = html.replace(/<head\b[^>]*>/i, match => `${match}\n<base href="/">`);
  if (options.promptDetail) html = renderPromptDetailHtml(html, options.promptDetail);
  if (options.sapuaDetail) {
    const s = options.sapuaDetail;
    html = html
      .replace(/<script\b[^>]*\bid=["']sapuaFaqSchema["'][^>]*>[\s\S]*?<\/script>\s*/i, "")
      .replace('<section id="sapuaCollectionView">', '<section id="sapuaCollectionView" hidden>')
      .replace('<section id="sapuaDetailView" hidden>', '<section id="sapuaDetailView">')
      .replace(/<span id="sapuaCrumbTitle">[\s\S]*?<\/span>/i, `<span id="sapuaCrumbTitle">${htmlEscape(s.title)}</span>`)
      .replace(/<h1 id="sapuaDetailTitle" class="sapua-detail-title">[\s\S]*?<\/h1>/i, `<h1 id="sapuaDetailTitle" class="sapua-detail-title">${htmlEscape(s.title)}</h1>`)
      .replace(/<p id="sapuaDetailDescription" class="sapua-detail-description">[\s\S]*?<\/p>/i, `<p id="sapuaDetailDescription" class="sapua-detail-description">${htmlEscape(s.description || "")}</p>`)
      .replace(/<img id="sapuaDetailPhoto"[^>]*>/i, `<img id="sapuaDetailPhoto" class="sapua-detail-photo" src="${htmlEscape(s.image || "")}" alt="${htmlEscape(s.title)}" loading="eager" fetchpriority="high" decoding="async">`);
    if (s.about) {
      html = html.replace(/<div id="sapuaAboutText">[\s\S]*?<\/div>/i, `<div id="sapuaAboutText">${formatRichTextHtml(s.about)}</div>`);
    }
    if (s.prompt) {
      const prompt2 = String(s.prompt2 || "").trim();
      const wordCount = String(s.prompt + (prompt2 ? " " + prompt2 : "")).trim().split(/\s+/).filter(Boolean).length;
      html = html.replace(/<pre id="sapuaPromptText">[\s\S]*?<\/pre>/i, `<pre id="sapuaPromptText">${htmlEscape(s.prompt)}</pre>`);
      html = html.replace(/<span id="sapuaSpecsWordCount">[\s\S]*?<\/span>/i, `<span id="sapuaSpecsWordCount">${wordCount} words</span>`);
      if (prompt2) {
        html = setPromptElementContent(html, "sapuaPromptEyebrow", "READY TO COPY · PART / CLIP 1");
        html = setPromptElementContent(html, "sapuaPromptHeadingTitle", "Part / Clip 1 Prompt");
        html = setPromptElementContent(html, "sapuaCopyPrompt", "Copy Part 1 Prompt");
        html = setPromptElementContent(html, "sapuaPromptText2", htmlEscape(prompt2));
        html = setPromptHidden(html, "sapuaPromptSection2", false);
      }
    }
    if (Array.isArray(s.sections) && s.sections.length) {
      const extraHtml = s.sections.map((sec) => {
        const h = htmlEscape(sec?.heading || "");
        const d = formatRichTextHtml(sec?.description || "");
        const linkTitle = htmlEscape(sec?.link_title || "");
        const linkUrl = safePromptImage(sec?.link_url);
        const imgUrl = safePromptImage(sec?.image_url);
        return `<section class="sapua-content-box sapua-extra-content-box">${h ? `<h2>${h}</h2>` : ""}${d ? `<div class="sapua-extra-description">${d}</div>` : ""}${linkUrl && linkTitle ? `<h3 class="sapua-extra-link-heading"><a href="${htmlEscape(linkUrl)}" target="_blank" rel="noopener noreferrer">${linkTitle}</a></h3>` : ""}${imgUrl ? `<img class="sapua-extra-image" src="${htmlEscape(imgUrl)}" alt="${h}" loading="lazy" decoding="async">` : ""}</section>`;
      }).join("");
      html = html.replace(/<section id="sapuaExtraSections"[^>]*>[\s\S]*?<\/section>/i, `<section id="sapuaExtraSections" class="sapua-extra-sections" aria-label="Additional Sapua information">${extraHtml}</section>`);
    }
    if (Array.isArray(s.related) && s.related.length) {
      const relatedHtml = s.related.map((r) => {
        const rImg = safePromptImage(r?.thumbnail_url || r?.image_url);
        return `<a class="sapua-related-card" href="${htmlEscape(sapuaPath(r))}">${rImg ? `<img src="${htmlEscape(rImg)}" alt="${htmlEscape(r.title || "Sapua prompt")}" loading="lazy" decoding="async">` : ""}<div class="sapua-related-card-body"><h3>${htmlEscape(r.title || "Sapua prompt")}</h3><span class="sapua-related-btn">Click Here · Open</span></div></a>`;
      }).join("");
      html = setPromptHidden(html, "sapuaRelatedSection", false);
      html = setPromptElementContent(html, "sapuaRelatedGrid", relatedHtml);
    }
  }
  if (options.categoryGuideHtml && !html.includes('id="categoryGuideBox"')) {
    if (options.categoryHeading) html = setPromptElementContent(html, "categoryTitle", htmlEscape(options.categoryHeading));
    if (options.categoryDesc) html = setPromptElementContent(html, "categoryDescription", htmlEscape(options.categoryDesc));
    html = html.replace('<div id="categoryPromptGrid"', options.categoryGuideHtml + '\n<div id="categoryPromptGrid"');
  }
  if (options.categoryCardsHtml) {
    html = setPromptElementContent(html, "categoryPromptGrid", options.categoryCardsHtml);
  }
  if (options.categoryStateText !== undefined) {
    html = setPromptElementContent(html, "categoryPageState", htmlEscape(options.categoryStateText));
  }
  if (options.fallbackHtml) html = html.replace(/<body\b[^>]*>/i, match => `${match}\n<noscript>${options.fallbackHtml}</noscript>`);
  const headers = new Headers(asset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
  return new Response(html, { status: 200, headers });
}

export function notFound() {
  return new Response("<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"robots\" content=\"noindex\"><title>Page not found | AI Artist Craft</title></head><body><h1>Page not found</h1><p>This prompt may have been unpublished or the URL is incorrect.</p><a href=\"/\">Return to AI Artist Craft</a></body></html>", {
    status: 404,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export function temporaryError() {
  return new Response("Temporarily unable to load this page. Please try again shortly.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "60" }
  });
}

export function parseIdFromSlug(value) {
  const match = String(value || "").match(/-(\d+)$/);
  return match ? { id: match[1], slug: String(value).slice(0, -(match[1].length + 1)) } : null;
}

export function redirectToCanonical(context, canonical) {
  const url = new URL(canonical, context.request.url);
  return Response.redirect(url.toString(), 301);
}
