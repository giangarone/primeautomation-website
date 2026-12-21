import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { renderSiteFooter, renderSiteHeader } from './site-chrome.mjs';

const root = new URL('../', import.meta.url);
const content = new URL('content/', root);

const assetPath = '../../assets';
const files = (await readdir(content)).filter(file => file.endsWith('.json')).sort();
const pages = await Promise.all(files.map(async file =>
  JSON.parse(await readFile(new URL(file, content), 'utf8'))
));
const paths = new Map(pages.map(page => [page.canonical, new URL(page.canonical).pathname]));

if (paths.size !== pages.length) throw new Error('Each page needs a unique canonical URL.');

const html = value => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

const chevronDownIcon = '<svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.25 8 10.25 12 6.25"/></svg>';
const arrowUpRightIcon = '<svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 11.5 11.5 4.5"/><path d="M5.5 4.5h6v6"/></svg>';

const heroFacts = {
  '/products/ai-trading-bot': ['No code required', 'Backtest + walk-forward', 'Crypto · Stocks · Futures'],
  '/products/no-code-builder': ['No code required', 'Natural-language AI', 'Backtest + walk-forward'],
  '/compare/primeautomation-vs-3commas': ['Side-by-side comparison', 'AI-assisted building', 'Crypto · Stocks · Futures'],
  '/compare/primeautomation-vs-cryptohopper': ['Side-by-side comparison', 'Natural-language AI', 'Crypto · Stocks · Futures'],
  '/use-cases/dca-bot': ['No code required', 'Backtest + walk-forward', 'Crypto · Stocks · Futures'],
  '/use-cases/futures-bot': ['No code required', 'Backtest + walk-forward', 'CME futures via TradeStation'],
  '/use-cases/grid-bot': ['No code required', 'Backtest + walk-forward', 'Crypto · Stocks · Futures'],
  '/exchanges/binance': ['No code required', 'Backtest + walk-forward', 'Binance execution not supported'],
  '/exchanges/bybit': ['No code required', 'Backtest + walk-forward', 'Bybit execution not supported'],
};

function link({ label, href }, style = 'text-link', icon = '→') {
  const localPath = paths.get(href);
  const target = localPath ? `../..${localPath}/` : href;
  return `<a class="${style}" href="${html(target)}">${html(label)}<span aria-hidden="true">${icon}</span></a>`;
}

function table([columns, ...rows], sectionId) {
  return `<div class="table-scroll" role="region" aria-labelledby="${sectionId}-title" tabindex="0">
          <table class="comparison-table">
            <colgroup><col class="feature-column"><col class="prime-column"><col></colgroup>
            <thead>
              <tr>${columns.map(column => `<th scope="col">${html(column)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${rows.map(([feature, ...cells]) => `<tr><th scope="row">${html(feature)}</th>${cells.map(cell => `<td>${html(cell)}</td>`).join('')}</tr>`).join('\n              ')}
            </tbody>
          </table>
        </div>`;
}

function renderItems(items, sectionId) {
  return items.map(item => {
    if (typeof item === 'string') return `<p>${html(item)}</p>`;
    if (item.href) return link(item);
    if (item.table) return table(item.table, sectionId);
    if (item.topics) {
      const ordered = item.layout === 'steps';
      const group = ordered ? 'ol' : 'div';
      const entry = ordered ? 'li' : 'div';
      const columns = !ordered && item.topics.length === 3 ? ' topic-grid--three' : '';
      return `<${group} class="${ordered ? 'steps' : 'topic-grid' + columns}">
          ${item.topics.map(topic => `<${entry} class="topic">
            <h3>${html(topic.heading)}</h3>
            ${renderItems(topic.items, sectionId)}
          </${entry}>`).join('\n          ')}
        </${group}>`;
    }
    throw new Error(`Unknown content block in ${sectionId}.`);
  }).join('\n        ');
}

function renderSection({ id, heading, items, rail }, disclaimer) {
  if (id === 'get-started') {
    const action = items.at(-1);
    return `<section class="section section--${id}" id="${id}" aria-labelledby="${id}-title">
        <div class="cta-panel">
          <h2 id="${id}-title">${html(heading)}</h2>
          <div class="section-content">
            ${renderItems(items.slice(0, -1), id)}
            ${link(action, 'button button--primary')}
            <p class="disclaimer"><strong>Disclaimer:</strong> ${html(disclaimer)}</p>
          </div>
        </div>
      </section>`;
  }

  const eyebrow = rail && id !== 'faq' ? `<p class="section-eyebrow">${html(rail)}</p>` : '';
  let body;
  if (id === 'faq') {
    body = `<div class="faq-list">
          ${items.map(({ question, items: answer }) => `<details name="aeo-faq">
            <summary>${html(question)}</summary>
            <div class="faq-answer">${renderItems(answer, id)}</div>
          </details>`).join('\n          ')}
        </div>`;
  } else {
    body = renderItems(items, id);
  }

  return `<section class="section section--${id}" id="${id}" aria-labelledby="${id}-title">
        ${eyebrow}
        <h2 id="${id}-title">${html(heading)}</h2>
        <div class="section-content">
          ${body}
        </div>
      </section>`;
}

function renderPage(page, canonical, path) {
  const { hero, title, description, sections, disclaimer } = page;
  const facts = heroFacts[path] ?? [];
  const firstSection = sections.find(({ rail }) => rail);
  const renderedSections = sections
    .map(section => renderSection(section, disclaimer))
    .join('\n        ');
  const faq = sections.find(section => section.id === 'faq');
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${canonical}#webpage`,
    url: canonical,
    name: title,
    description,
    inLanguage: 'en',
    mainEntity: faq.items.map(({ question, items }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: items.join('\n\n') },
    })),
  };
  const schema = JSON.stringify(structuredData, null, 2).replaceAll('<', '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#080808">
  <title>${html(title)}</title>
  <meta name="description" content="${html(description)}">
  <link rel="canonical" href="${html(canonical)}">
  <link rel="icon" href="../../favicon.ico" sizes="48x48" type="image/x-icon">
  <link rel="icon" href="../../favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="../../favicon.png">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Prime Automation">
  <meta property="og:title" content="${html(title)}">
  <meta property="og:description" content="${html(description)}">
  <meta property="og:url" content="${html(canonical)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${html(title)}">
  <meta name="twitter:description" content="${html(description)}">
  <link rel="preload" href="${assetPath}/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${assetPath}/aeo.css">
  <link rel="stylesheet" href="${assetPath}/site-chrome.css">
  <script src="${assetPath}/contents.js" defer></script>
  <script type="application/ld+json">
${schema}
  </script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
  ${renderSiteHeader(assetPath)}
  <main id="main-content" tabindex="-1">
    <header class="hero">
      <div class="hero-orbs" aria-hidden="true">
        <div class="hero-orbs-band">
          <span class="hero-orb hero-orb--orange"></span>
          <span class="hero-orb hero-orb--red"></span>
          <span class="hero-orb hero-orb--pink"></span>
          <span class="hero-orb hero-orb--blue"></span>
        </div>
      </div>
      <div class="shell">
        <div class="hero-copy">
          <h1>${html(hero.heading)}</h1>
          <p class="tagline">${html(hero.tagline)}</p>
          <div class="hero-intro">
            ${renderItems(hero.intro)}
          </div>
          <div class="hero-actions">
            ${hero.actions.map((action, i) => {
              if (i === 0) return link(action, 'button button--primary');
              const icon = action.href.startsWith('#') ? chevronDownIcon : arrowUpRightIcon;
              return link(action, 'button button--secondary', icon);
            }).join('\n            ')}
          </div>
          ${facts.length ? `<ul class="hero-facts" aria-label="Page highlights">
            ${facts.map(fact => `<li>${html(fact)}</li>`).join('\n            ')}
          </ul>` : ''}
        </div>
      </div>
      ${firstSection ? `<a class="hero-scroll" href="#${firstSection.id}" aria-label="Scroll to ${html(firstSection.rail)}">
        <span aria-hidden="true">${chevronDownIcon}</span>
      </a>` : ''}
    </header>
    <div class="shell reading-layout">
      <aside class="contents">
        <nav aria-label="On this page">
          <p>On this page</p>
          <ul>
            ${sections.filter(({ rail }) => rail).map(({ id, rail }) => `<li><a href="#${id}">${html(rail)}</a></li>`).join('\n            ')}
          </ul>
        </nav>
      </aside>
      <article class="article" aria-label="${html(hero.heading)}">
        ${renderedSections}
      </article>
    </div>
  </main>
  ${renderSiteFooter()}
</body>
</html>
`;
}

for (const page of pages) {
  const path = paths.get(page.canonical);
  if (!/^\/[a-z0-9-]+\/[a-z0-9-]+$/.test(path)) {
    throw new Error(`Unsupported page path: ${path}`);
  }
  const dir = new URL(`.${path}/`, root);
  await mkdir(dir, { recursive: true });
  await writeFile(new URL('index.html', dir), renderPage(page, page.canonical, path));
}
console.log(`Built ${pages.length} Prime Automation pages.`);
