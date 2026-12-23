#!/usr/bin/env node
// Builds the site into dist/.
//   1. copies the hand-written assets (icons, images, scripts, styles)
//   2. builds every page in pages/*.html (front matter + <main>) inside the shared header, footer and head
//   3. generates the newsroom (index, one page per post, RSS, posts.json) from newsroom/posts/*.md
//   4. generates the legal pages from legal/*.md, the 404 page and sitemap.xml
// Zero dependencies. Flags: --samples (include `sample: true` posts), --drafts (include `draft: true` posts and legal pages).
// Production builds use neither flag, so placeholder and draft posts never ship.

import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = path.join(ROOT, process.env.RPC_OUT || 'dist');

const SITE = 'https://reachpointcapital.com';
const OG_IMAGE = `${SITE}/assets/og-card.jpg`; // 1200x630 link-preview card
const ICON_FILES = ['favicon.ico', 'icon.svg', 'icon-96.png', 'apple-touch-icon.png']; // the files the tab-icon links point to
const LOGO = `${SITE}/logo-stacked.png`;
const ORG_ID = `${SITE}/#organization`;
const WEBSITE_ID = `${SITE}/#website`;
const CATEGORIES = ['Company', 'Research', 'Product', 'Press'];
const PAGE_TYPES = ['WebPage', 'AboutPage', 'ContactPage', 'CollectionPage']; // allowed values of a page's `schema` front matter
const NEWSROOM_TITLE = 'Newsroom: Company News and Updates — Reach Point Capital';
const NEWSROOM_DESCRIPTION = 'Company news, research notes and product updates from Reach Point Capital, the holding company behind Multiple, Tranche_ and Reach Point Lab.';
const SKIP_AT_ROOT = new Set([
  '.git', '.gitignore', '.claude', '.vercel', '.DS_Store', 'node_modules', 'dist', 'docs',
  'scripts', 'newsroom', 'legal', 'pages', 'package.json', 'package-lock.json', 'vercel.json', 'README.md',
  'AGENTS.md', 'CLAUDE.md', // instructions for AI agents, not part of the site
]);
// Folders the site already uses, which a legal page may not take over.
const RESERVED = ['assets', 'newsroom', 'dist', 'pages', 'research', 'lab', 'thesis', 'about', 'contact', 'tranche', 'access'];

// ── small helpers ──────────────────────────────────────────────────────────
const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtDate = (iso) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const fmtLong = (iso) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const rfc822 = (iso) => new Date(`${iso}T12:00:00Z`).toUTCString();
// "December 12, 2026" (the way legal pages write their date) → "2026-12-12"; an empty string when it does not parse.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function legalDateIso(text) {
  const m = String(text).trim().match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  const month = m ? MONTHS.indexOf(m[1]) : -1;
  return month < 0 ? '' : `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

// ── markdown (headings, paragraphs, lists, quotes, code, links, bold/italic) ─
function inline(text) {
  const codes = [];
  let s = esc(text).replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = s.replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, (_, label, href) => {
    const ok = /^(https?:\/\/|mailto:|\/|#)/i.test(href);
    if (!ok) return label;
    const external = /^https?:/i.test(href);
    return `<a href="${href}"${external ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])_([^_\s][^_]*)_(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`);
}

function renderMarkdown(src) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    let m;
    if (/^```/.test(line)) {
      const code = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
    } else if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
      const level = Math.max(2, m[1].length); // the post title is the page's h1
      out.push(`<h${level}>${inline(m[2])}</h${level}>`);
      i++;
    } else if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      out.push('<hr />');
      i++;
    } else if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${inline(quote.join(' '))}</blockquote>`);
    } else if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^[-*]\s+/, ''));
      out.push(`<ul>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>`);
    } else if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) items.push(lines[i++].replace(/^\d+\.\s+/, ''));
      out.push(`<ol>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</ol>`);
    } else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>\s?|[-*]\s+|\d+\.\s+|-{3,}$|\*{3,}$)/.test(lines[i])) {
        para.push(lines[i++]);
      }
      out.push(`<p>${inline(para.join(' '))}</p>`);
    }
  }
  return out.join('\n');
}

// ── front matter, posts and pages ──────────────────────────────────────────
// The `---` block at the top of a markdown or page file: simple "key: value" lines, then the body.
function frontMatter(file, raw) {
  const m = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing the --- front matter block at the top`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i < 1) throw new Error(`${file}: can't read front-matter line "${line}"`);
    let v = line.slice(i + 1).trim();
    if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1);
    meta[line.slice(0, i).trim()] = v;
  }
  return { meta, body: m[2].trim() };
}

function parsePost(file, raw) {
  const { meta, body } = frontMatter(file, raw);
  const slug = path.basename(file, '.md');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`${file}: file name must be lowercase words joined by dashes, e.g. my-first-update.md`);
  }
  if (!meta.title) throw new Error(`${file}: "title" is required`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '') || Number.isNaN(Date.parse(meta.date))) {
    throw new Error(`${file}: "date" must look like 2026-10-15`);
  }
  if (!CATEGORIES.includes(meta.category)) {
    throw new Error(`${file}: "category" must be one of ${CATEGORIES.join(', ')} (got "${meta.category || ''}")`);
  }
  if (!meta.summary) throw new Error(`${file}: "summary" is required (one or two sentences)`);
  const words = body.split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title: meta.title,
    date: meta.date,
    category: meta.category,
    summary: meta.summary,
    draft: meta.draft === 'true',
    sample: meta.sample === 'true',
    minutes: Math.max(1, Math.round(words / 200)),
    html: renderMarkdown(body),
    url: `/newsroom/${slug}/`,
  };
}

async function loadPosts({ samples, drafts }) {
  const dir = path.join(ROOT, 'newsroom', 'posts');
  const files = (await fs.readdir(dir).catch(() => []))
    .filter((f) => f.endsWith('.md') && !f.startsWith('_'));
  const posts = [];
  for (const f of files) posts.push(parsePost(f, await fs.readFile(path.join(dir, f), 'utf8')));
  return posts
    .filter((p) => (samples || !p.sample) && (drafts || !p.draft))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

// pages/_defs.html (icon symbols), _header.html and _footer.html are shared by every page; the other files in pages/ are the pages.
async function loadParts() {
  const read = async (f) => (await fs.readFile(path.join(ROOT, 'pages', f), 'utf8')).trim();
  const [defs, header, footer] = await Promise.all([read('_defs.html'), read('_header.html'), read('_footer.html')]);
  // The tab-icon links carry a short fingerprint of the icon files (`?v=`). A browser that cached a missing or old icon for this
  // site then sees a new address and fetches the current icon; the fingerprint changes by itself whenever an icon file changes.
  const fingerprint = createHash('sha1');
  for (const f of ICON_FILES) fingerprint.update(await fs.readFile(path.join(ROOT, f)));
  return { defs, header, footer, iconV: fingerprint.digest('hex').slice(0, 8) };
}

async function loadPages() {
  const dir = path.join(ROOT, 'pages');
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.html') && !f.startsWith('_')).sort();
  const pages = [];
  for (const f of files) {
    const { meta, body } = frontMatter(`pages/${f}`, await fs.readFile(path.join(dir, f), 'utf8'));
    for (const key of ['path', 'title', 'description']) {
      if (!meta[key]) throw new Error(`pages/${f}: "${key}" is required in the front matter`);
    }
    if (!/^\/([a-z0-9-]+\/)*$/.test(meta.path)) throw new Error(`pages/${f}: "path" must look like /research/ or /`);
    // `updated` is the date the page's content last changed; it becomes the sitemap's <lastmod>. A missing date leaves lastmod out rather than guessing.
    if (meta.updated && !/^\d{4}-\d{2}-\d{2}$/.test(meta.updated)) throw new Error(`pages/${f}: "updated" must look like 2026-12-20`);
    if (!meta.updated) console.warn(`pages/${f}: no "updated" date, so its sitemap entry will have no lastmod`);
    if (meta.schema && !PAGE_TYPES.includes(meta.schema)) throw new Error(`pages/${f}: "schema" must be one of ${PAGE_TYPES.join(', ')}`);
    // `noindex: true` is for pages that belong to a visitor and not to search results (the /access/ pages): they are built with a noindex tag and
    // no canonical address or structured data, and are left out of sitemap.xml, llms.txt and breadcrumbs. `referrer: no-referrer` keeps the
    // address (which can carry a one-time link token) from being sent to anyone else.
    if (meta.noindex && meta.noindex !== 'true') throw new Error(`pages/${f}: "noindex" must be true when present`);
    if (meta.referrer && meta.referrer !== 'no-referrer') throw new Error(`pages/${f}: "referrer" must be no-referrer when present`);
    pages.push({ file: f, meta, body });
  }
  return pages;
}

// ── page shell ─────────────────────────────────────────────────────────────
const headLinks = (v) => `  <meta name="theme-color" content="#07111F" />
  <meta name="color-scheme" content="dark" />
  <link rel="icon" href="/favicon.ico?v=${v}" sizes="32x32" />
  <link rel="icon" href="/icon.svg?v=${v}" type="image/svg+xml" />
  <link rel="icon" href="/icon-96.png?v=${v}" type="image/png" sizes="96x96" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${v}" />
  <link rel="manifest" href="/site.webmanifest" />
  <link rel="alternate" type="application/rss+xml" title="Reach Point Capital Newsroom" href="/newsroom/feed.xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant:ital,wght@0,400;1,400&family=Epilogue:wght@300;400;500;600&family=Syne:wght@500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/site.css" />`;

// Structured data. The home page carries the full Organization and WebSite; every other page carries a WebPage (or a more specific
// type), its breadcrumb trail and, where the page is about one, the application. Pages name the organization and site inline, because
// a search engine reads each page's data on its own.
const ORGANIZATION_LD = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: 'Reach Point Capital',
  legalName: 'Reach Point Capital LLC',
  url: `${SITE}/`,
  logo: LOGO,
  email: 'info@reachpointcapital.com',
  foundingDate: '2025',
  duns: '144956431', // printed in the footer of every page
  description: 'A holding company building at the intersection of alternative investment research and applied technology.',
  address: { '@type': 'PostalAddress', addressLocality: 'Westport', addressRegion: 'CT', addressCountry: 'US' },
  contactPoint: [
    { '@type': 'ContactPoint', contactType: 'general inquiries', email: 'info@reachpointcapital.com' },
    { '@type': 'ContactPoint', contactType: 'technical support', email: 'developer@reachpointcapital.com' },
  ],
  subOrganization: { '@type': 'Organization', name: 'Reach Point Lab', url: 'https://reachpointlab.com/' },
};
const WEBSITE_LD = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: 'Reach Point Capital',
  url: `${SITE}/`,
  description: ORGANIZATION_LD.description,
  inLanguage: 'en-US',
  publisher: { '@id': ORG_ID },
};
const HOME_LD = { '@context': 'https://schema.org', '@graph': [ORGANIZATION_LD, WEBSITE_LD] };
const ORG_REF = { '@type': 'Organization', '@id': ORG_ID, name: 'Reach Point Capital', url: `${SITE}/` };
const WEBSITE_REF = { '@type': 'WebSite', '@id': WEBSITE_ID, name: 'Reach Point Capital', url: `${SITE}/` };

// The two research platforms, described on their own pages (keyed by page path). Only facts the pages state: Multiple (formerly Meridian) is free, Tranche_ is in beta.
const APPLICATIONS = {
  '/research/multiple/': {
    '@type': 'WebApplication',
    name: 'Multiple',
    alternateName: 'Meridian',
    url: 'https://multiple.reachpointcapital.com/',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  },
  '/research/tranche/': {
    '@type': 'WebApplication',
    name: 'Tranche_',
    url: `${SITE}/tranche/`,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Any',
  },
};

const ldScript = (data) => `  <script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n`;

// `trail` lists the pages between Home and this one, as [{ name, url }], this page last.
function breadcrumb(url, trail) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: [{ name: 'Home', url: `${SITE}/` }, ...trail].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
  };
}

function pageLd({ url, name, description, type = 'WebPage', modified = '', trail, extra = [] }) {
  return ldScript({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': type, '@id': `${url}#webpage`, url, name, description, inLanguage: 'en-US',
        ...(modified ? { dateModified: modified } : {}),
        isPartOf: WEBSITE_REF, publisher: ORG_REF, breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      breadcrumb(url, trail),
      ...extra,
    ],
  });
}

// The name a page goes by in breadcrumbs and in llms.txt: its `crumb` front matter, else the part of the title before the dash.
const crumbOf = (meta) => meta.crumb || meta.title.split(' — ')[0];

// Pages between Home and `pathname` that exist as pages: /research/multiple/ → Research, Multiple.
function trailFor(pathname, names) {
  const parts = pathname.split('/').filter(Boolean);
  const trail = [];
  for (let i = 1; i <= parts.length; i++) {
    const p = `/${parts.slice(0, i).join('/')}/`;
    if (names.has(p)) trail.push({ name: names.get(p), url: `${SITE}${p}` });
  }
  return trail;
}

// `nav` names the header link(s) to mark as the current page, comma separated (empty for pages that are not in the nav).
function markNav(header, nav) {
  let out = header;
  for (const key of String(nav || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    out = out.replaceAll(`data-nav="${key}"`, `data-nav="${key}" aria-current="page"`);
  }
  return out;
}

// `body` is the page's own <main>. The home page places the header inside its mountain scene with a {{header}} marker.
// `canonical` is left out for pages that should not name a canonical address, such as the 404 page.
// `scripts` lists page-specific scripts to load after the shared one (for example the research page's model).
// `article` is a list of [property, content] pairs for Open Graph article tags (published time, section).
function shell(parts, { title, description, canonical, ogType = 'website', article = [], noindex = false, referrer = '', analytics = true, nav = '', bodyClass = '', jsonLd = '', scripts = [], body }) {
  const header = markNav(parts.header, nav);
  const placed = body.includes('{{header}}') ? body.replace('{{header}}', () => header) : `${header}\n${body}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="${noindex ? 'noindex' : 'max-image-preview:large, max-snippet:-1'}" />
${referrer ? `  <meta name="referrer" content="${referrer}" />\n` : ''}${canonical ? `  <link rel="canonical" href="${canonical}" />\n` : ''}  <meta property="og:site_name" content="Reach Point Capital" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
${canonical ? `  <meta property="og:url" content="${canonical}" />\n` : ''}  <meta property="og:type" content="${ogType}" />
  <meta property="og:locale" content="en_US" />
${article.map(([property, content]) => `  <meta property="${property}" content="${esc(content)}" />\n`).join('')}  <meta property="og:image" content="${OG_IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Reach Point Capital — Capital. Research. Technology." />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${OG_IMAGE}" />
  <meta name="twitter:image:alt" content="Reach Point Capital — Capital. Research. Technology." />
${headLinks(parts.iconV)}
${jsonLd}</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
<a class="skip-link" href="#main">Skip to content</a>
${parts.defs}
${placed}
${parts.footer}
<script src="/assets/site.js" defer></script>
${scripts.map((src) => `<script src="${src}" defer></script>\n`).join('')}${analytics ? '<script defer src="/_vercel/insights/script.js"></script>' : ''}
</body>
</html>
`;
}

// ── newsroom templates ─────────────────────────────────────────────────────
const arrow = '<span aria-hidden="true">→</span>';
const sampleFlag = (p) => (p.sample ? '<span class="sample-flag">Sample</span>' : p.draft ? '<span class="sample-flag">Draft</span>' : '');

// A title set as two lines, the second in italics: "What’s live at / Reach Point Capital".
function titleHtml(title, lineBreak) {
  const words = title.split(/\s+/).filter(Boolean).map(esc);
  if (words.length < 4) return words.join(' ');
  const cut = words.length - Math.floor(words.length / 2);
  return `${words.slice(0, cut).join(' ')}${lineBreak ? '<br>' : ' '}<em>${words.slice(cut).join(' ')}</em>`;
}

function storyHtml(p) {
  return `<a class="story" href="${p.url}"><canvas aria-hidden="true" width="1400" height="810" class="print" data-art="news"></canvas><div><span class="meta">${esc(p.category)} &nbsp;·&nbsp; ${fmtLong(p.date)}${sampleFlag(p)}</span><h2>${titleHtml(p.title, true)}</h2><p>${esc(p.summary)}</p><span class="underline">Read update</span></div></a>`;
}

function newsBand(posts) {
  if (!posts.length) return '';
  return `<section class="band"><div class="kicker"><i></i>Newsroom</div>${storyHtml(posts[0])}</section>`;
}

function newsRow(p) {
  return `<a class="news-row" href="${p.url}"><span class="meta">${esc(p.category)} &nbsp;·&nbsp; ${fmtDate(p.date)}${sampleFlag(p)}</span><h2>${esc(p.title)}</h2><span class="turn" aria-hidden="true">→</span><p>${esc(p.summary)}</p></a>`;
}

function newsroomBody(posts) {
  const [latest, ...rest] = posts;
  const list = latest
    ? `${storyHtml(latest)}${rest.length ? `<div class="news-list" aria-label="Earlier announcements">${rest.map(newsRow).join('')}</div>` : ''}`
    : `<section class="essay news-empty"><div><div class="kicker"><i></i>Coming soon</div><h2>First updates <em>coming soon.</em></h2></div><div><p>Company news, research notes and product updates will be published here.</p></div></section>`;
  return `<main id="main" class="inner page"><div class="heading"><div class="kicker"><i></i>Newsroom</div><h1>Firm <em>announcements.</em></h1></div>${list}<section class="essay"><div><div class="kicker"><i></i>Press inquiries</div><h2>Correspondence with the firm.</h2></div><div><p>For background on Reach Point Capital, its research platforms or its operating businesses, please contact the firm in Westport, Connecticut.</p><p>For questions about a published announcement, please include its title and publication date so we can direct your inquiry.</p><a class="underline" href="/contact/">Contact the firm ${arrow}</a></div></section></main>`;
}

function postBody(p, newer, older) {
  const link = (label, post) => post
    ? `<a href="${post.url}"><span class="meta">${label}</span><span>${esc(post.title)}</span></a>`
    : '<span></span>';
  const banner = p.sample
    ? '<p class="banner">Placeholder post for the local preview. It is excluded from the production build.</p>'
    : p.draft ? '<p class="banner">Draft post for the local preview. It is excluded from the production build.</p>' : '';
  return `<main id="main" class="inner page"><article class="article"><a class="crumb" href="/newsroom/">Newsroom</a><div class="kicker"><i></i>${esc(p.category)} · ${fmtLong(p.date)} · ${p.minutes} min read</div><h1>${titleHtml(p.title, false)}</h1>
<p class="intro">${esc(p.summary)}</p>${banner}<canvas aria-hidden="true" width="1400" height="810" class="print" data-art="news"></canvas>
${p.html}
${newer || older ? `<nav class="post-nav" aria-label="More updates">${link('Newer', newer)}${link('Older', older)}</nav>` : ''}
</article></main>`;
}

function postJsonLd(p) {
  if (p.sample || p.draft) return '';
  const url = `${SITE}${p.url}`;
  return ldScript({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'NewsArticle',
        '@id': `${url}#article`,
        headline: p.title,
        description: p.summary,
        datePublished: p.date,
        dateModified: p.date, // posts carry one date; a revised post would need its own `modified` field
        inLanguage: 'en-US',
        articleSection: p.category,
        mainEntityOfPage: url,
        image: OG_IMAGE,
        author: { '@type': 'Organization', name: 'Reach Point Capital' },
        publisher: { ...ORG_REF, logo: { '@type': 'ImageObject', url: LOGO } },
      },
      breadcrumb(url, [{ name: 'Newsroom', url: `${SITE}/newsroom/` }, { name: p.title, url }]),
    ],
  });
}

function feedXml(posts) {
  const items = posts.map((p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}${p.url}</link>
      <guid isPermaLink="true">${SITE}${p.url}</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <category>${esc(p.category)}</category>
      <description>${esc(p.summary)}</description>
    </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Reach Point Capital Newsroom</title>
    <link>${SITE}/newsroom/</link>
    <description>Company news, research notes and product updates from Reach Point Capital.</description>
    <language>en-us</language>
${items}
  </channel>
</rss>
`;
}

// ── legal pages and the 404 page ───────────────────────────────────────────
// legal/*.md become /privacy/, /disclaimer/ and so on. A page marked `draft: true` is a placeholder for legal review:
// like draft posts it is built for the local preview only, and the footer links appear only for pages that are built,
// so a production build cannot ship placeholder legal text.
async function loadLegal({ drafts }) {
  const dir = path.join(ROOT, 'legal');
  const files = (await fs.readdir(dir).catch(() => [])).filter((f) => f.endsWith('.md') && !f.startsWith('_'));
  const pages = [];
  for (const f of files) {
    const slug = path.basename(f, '.md');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || RESERVED.includes(slug)) {
      throw new Error(`legal/${f}: file name must be lowercase words joined by dashes and must not clash with a site folder`);
    }
    const { meta, body } = frontMatter(`legal/${f}`, await fs.readFile(path.join(dir, f), 'utf8'));
    if (!meta.title) throw new Error(`legal/${f}: "title" is required`);
    pages.push({
      slug,
      title: meta.title,
      summary: meta.summary || '',
      updated: meta.updated || '',
      modified: legalDateIso(meta.updated || ''),
      link: meta.link || meta.title,
      order: Number(meta.order) || 99,
      draft: meta.draft === 'true',
      html: renderMarkdown(body),
      url: `/${slug}/`,
    });
  }
  return pages
    .filter((p) => drafts || !p.draft)
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

// Fills the footer's {{legal}} marker with the row of legal links (shared by every page). No pages built, no links.
function withLegalLinks(footer, pages) {
  const links = pages.length
    ? `<nav class="footer-legal" aria-label="Legal">${pages.map((p) => `<a href="${p.url}">${esc(p.link)}</a>`).join('')}</nav>`
    : '';
  return footer.replace('{{legal}}', () => links);
}

function legalBody(p) {
  // Square-bracketed capitals in a draft are fill-in-the-blank markers for counsel; make them easy to spot.
  const html = p.draft ? p.html.replace(/\[([A-Z][^\]<]*)\]/g, '<mark class="placeholder">[$1]</mark>') : p.html;
  return `<main id="main" class="inner page"><article class="article legal"><a class="crumb" href="/">Home</a><div class="kicker"><i></i>Legal</div><h1>${esc(p.title)}</h1>
${p.summary ? `<p class="intro">${esc(p.summary)}</p>` : ''}${p.updated ? `<p class="legal-meta">Last updated ${esc(p.updated)}</p>` : ''}
${p.draft ? '<p class="banner">Draft for legal review. This text is a placeholder: it appears in the local preview only and is left out of the production build until <code>draft: true</code> is removed from its file in <code>legal/</code>.</p>' : ''}
${html}
</article></main>`;
}

function notFoundBody() {
  return `<main id="main" class="inner page page-404"><div class="heading"><div class="kicker"><i></i>Error 404</div><h1>Page <em>not found.</em></h1></div><section class="essay"><div><div class="kicker"><i></i>Where to next</div><h2>That address doesn’t lead anywhere.</h2></div><div><p>It may have moved, or the link may be mistyped. Try the home page or the newsroom, or write to us.</p><div class="tool-links"><a class="underline" href="/">Home ${arrow}</a><a class="underline" href="/newsroom/">Newsroom ${arrow}</a><a class="underline" href="/contact/">Contact ${arrow}</a></div></div></section></main>`;
}

// <lastmod> is the date the page's content last changed (a page's `updated`, a post's date, a legal page's "Last updated" date), never the
// build date: search engines stop trusting lastmod when every URL changes on every deploy. The home page also shows the latest post.
// An entry with no known date simply has no lastmod. <priority> and <changefreq> are left out: Google and Bing ignore them.
function sitemapXml(pages, posts, legal = []) {
  const latest = posts[0]?.date || '';
  const newest = (a, b) => (a > b ? a : b);
  const urls = [
    ...pages.map((p) => ({ loc: `${SITE}${p.meta.path}`, lastmod: p.meta.path === '/' ? newest(p.meta.updated || '', latest) : p.meta.updated || '' })),
    // Tranche_ lives under this address but is built from its own project, so it is listed by hand, with no date to guess.
    { loc: `${SITE}/tranche/`, lastmod: '' },
    { loc: `${SITE}/newsroom/`, lastmod: latest },
    ...posts.map((p) => ({ loc: `${SITE}${p.url}`, lastmod: p.date })),
    ...legal.map((p) => ({ loc: `${SITE}${p.url}`, lastmod: p.modified })),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `
    <lastmod>${u.lastmod}</lastmod>` : ''}
  </url>`).join('\n')}
</urlset>
`;
}

// llms.txt: a plain-text map of the site for AI assistants, written from the same titles and descriptions the pages carry,
// so it never says anything the pages do not.
function llmsTxt(pages, posts, legal) {
  const entry = (name, url, text) => `- [${name}](${url})${text ? `: ${text}` : ''}`;
  const section = (title, lines) => `## ${title}\n${lines.join('\n')}\n`;
  const pageEntries = (list) => [...list].sort((a, b) => a.meta.path.localeCompare(b.meta.path))
    .map((p) => entry(crumbOf(p.meta), `${SITE}${p.meta.path}`, p.meta.description));
  const research = pages.filter((p) => p.meta.path.startsWith('/research/'));
  const lab = pages.filter((p) => p.meta.path === '/lab/');
  const company = pages.filter((p) => !research.includes(p) && !lab.includes(p));
  return `# Reach Point Capital

> ${ORGANIZATION_LD.description} Reach Point Capital LLC is based in Westport, Connecticut.

${section('Company', pageEntries(company))}
${section('Reach Point Research', pageEntries(research))}
${section('Reach Point Lab', pageEntries(lab))}
${section('Newsroom', [
    entry('Newsroom', `${SITE}/newsroom/`, NEWSROOM_DESCRIPTION),
    ...posts.map((p) => entry(p.title, `${SITE}${p.url}`, p.summary)),
    entry('RSS feed', `${SITE}/newsroom/feed.xml`, ''),
  ])}
${section('Online', [
    entry('Multiple', 'https://multiple.reachpointcapital.com/', ''),
    entry('Tranche_', `${SITE}/tranche/`, ''),
    entry('Reach Point Lab', 'https://reachpointlab.com/', ''),
  ])}
${section('Legal', legal.map((p) => entry(p.title, `${SITE}${p.url}`, p.summary)))}`;
}

// ── build ──────────────────────────────────────────────────────────────────
export async function build({ samples = false, drafts = false } = {}) {
  const [base, pages, posts, legal] = await Promise.all([
    loadParts(),
    loadPages(),
    loadPosts({ samples, drafts }),
    loadLegal({ drafts }),
  ]);
  const parts = { ...base, footer: withLegalLinks(base.footer, legal) };

  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });
  for (const entry of await fs.readdir(ROOT)) {
    if (SKIP_AT_ROOT.has(entry) || /^dist(-|$)/.test(entry)) continue;
    await fs.cp(path.join(ROOT, entry), path.join(DIST, entry), {
      recursive: true,
      filter: (src) => path.basename(src) !== '.DS_Store',
    });
  }

  const write = async (rel, content) => {
    const file = path.join(DIST, rel);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, content);
  };

  // hand-written pages: pages/<name>.html → <path>index.html
  const published = posts.filter((p) => !p.sample && !p.draft);
  const indexable = pages.filter(({ meta }) => meta.noindex !== 'true'); // what search engines, the sitemap, llms.txt and breadcrumbs may name
  const names = new Map([...indexable.map(({ meta }) => [meta.path, crumbOf(meta)]), ['/newsroom/', 'Newsroom']]); // page path → breadcrumb name
  await Promise.all(pages.map(({ meta, body, file }) => {
    if (meta.path === '/newsroom/') throw new Error(`pages/${file}: /newsroom/ is generated from newsroom/posts, not written by hand`);
    const url = `${SITE}${meta.path}`;
    const app = APPLICATIONS[meta.path];
    const hidden = meta.noindex === 'true';
    return write(`${meta.path.slice(1)}index.html`, shell(parts, {
      title: meta.title,
      description: meta.description,
      canonical: hidden ? '' : url,
      noindex: hidden,
      referrer: meta.referrer || '',
      analytics: !hidden, // account pages carry one-time links and are never counted
      nav: meta.nav,
      bodyClass: meta.class,
      scripts: (meta.scripts || '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => `/assets/${s}.js`),
      jsonLd: hidden ? '' : meta.jsonld === 'organization' ? ldScript(HOME_LD) : pageLd({
        url,
        name: meta.title,
        description: meta.description,
        type: meta.schema || 'WebPage',
        modified: meta.updated,
        trail: trailFor(meta.path, names),
        extra: app ? [{ ...app, description: meta.description, inLanguage: 'en-US', publisher: ORG_REF }] : [],
      }),
      body: body.replace('{{newsroom-band}}', () => newsBand(published)),
    }));
  }));

  await Promise.all(legal.map((p) => write(`${p.slug}/index.html`, shell(parts, {
    title: `${p.title} — Reach Point Capital`,
    description: p.summary || p.title,
    canonical: `${SITE}${p.url}`,
    noindex: p.draft,
    bodyClass: 'page-legal',
    jsonLd: p.draft ? '' : pageLd({
      url: `${SITE}${p.url}`,
      name: `${p.title} — Reach Point Capital`,
      description: p.summary || p.title,
      modified: p.modified,
      trail: [{ name: p.title, url: `${SITE}${p.url}` }],
    }),
    body: legalBody(p),
  }))));
  await write('404.html', shell(parts, { // Vercel serves this for any address that does not exist
    title: 'Page not found — Reach Point Capital',
    description: 'The page you were looking for could not be found.',
    noindex: true,
    bodyClass: 'page-404',
    body: notFoundBody(),
  }));

  await write('newsroom/index.html', shell(parts, {
    title: NEWSROOM_TITLE,
    description: NEWSROOM_DESCRIPTION,
    canonical: `${SITE}/newsroom/`,
    nav: 'newsroom',
    bodyClass: 'page-newsroom',
    jsonLd: pageLd({
      url: `${SITE}/newsroom/`,
      name: NEWSROOM_TITLE,
      description: NEWSROOM_DESCRIPTION,
      type: 'CollectionPage',
      modified: published[0]?.date,
      trail: [{ name: 'Newsroom', url: `${SITE}/newsroom/` }],
    }),
    body: newsroomBody(posts),
  }));

  await Promise.all(posts.map((p, i) => write(`newsroom/${p.slug}/index.html`, shell(parts, {
    title: `${p.title} — Reach Point Capital`,
    description: p.summary,
    canonical: `${SITE}${p.url}`,
    ogType: 'article',
    article: [['article:published_time', p.date], ['article:modified_time', p.date], ['article:section', p.category]],
    noindex: p.sample || p.draft,
    nav: 'newsroom',
    bodyClass: 'page-newsroom page-post',
    jsonLd: postJsonLd(p),
    body: postBody(p, posts[i - 1], posts[i + 1]),
  }))));

  await write('newsroom/feed.xml', feedXml(published));
  await write('newsroom/posts.json', JSON.stringify(posts.map((p) => ({
    slug: p.slug, title: p.title, date: p.date, dateLabel: fmtDate(p.date),
    category: p.category, summary: p.summary, url: p.url, sample: p.sample, draft: p.draft,
  })), null, 2));
  const live = legal.filter((p) => !p.draft);
  await write('sitemap.xml', sitemapXml(indexable, published, live));
  await write('llms.txt', llmsTxt(indexable, published, live));

  return { posts: posts.length, samples: posts.filter((p) => p.sample).length, legal: legal.length, pages: pages.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = new Set(process.argv.slice(2));
  build({ samples: args.has('--samples'), drafts: args.has('--drafts') })
    .then(({ posts, samples, legal, pages }) => console.log(`Built dist/ — ${pages} pages, ${posts} newsroom post${posts === 1 ? '' : 's'}${samples ? ` (${samples} sample)` : ''}, ${legal} legal page${legal === 1 ? '' : 's'}, 404 page`))
    .catch((err) => { console.error(`Build failed: ${err.message}`); process.exit(1); });
}
