import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { renderSiteFooter, renderSiteHeader } from './site-chrome.mjs';

const root = new URL('../', import.meta.url);
const content = new URL('content/', root);
const pagesBase = new URL('https://giangarone.github.io/primeautomation-website/');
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

function link({ label, href }, style = 'text-link') {
  const localPath = paths.get(href);
  const target = localPath ? `../..${localPath}/` : href;
  return `<a class="${style}" href="${html(target)}">${html(label)}<span aria-hidden="true">→</span></a>`;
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

function renderSection({ id, heading, items }, disclaimer) {
  let body;
  if (id === 'faq') {
    body = `<div class="faq-list">
          ${items.map(({ question, items: answer }) => `<details name="aeo-faq">
            <summary>${html(question)}</summary>
            <div class="faq-answer">${renderItems(answer, id)}</div>
          </details>`).join('\n          ')}
        </div>`;
  } else if (id === 'get-started') {
    const action = items.at(-1);
    body = `${renderItems(items.slice(0, -1), id)}
          ${link(action, 'button button--primary')}
          <p class="disclaimer"><strong>Disclaimer:</strong> ${html(disclaimer)}</p>`;
  } else {
    body = renderItems(items, id);
  }

  return `<section class="section section--${id}" id="${id}" aria-labelledby="${id}-title">
        <h2 id="${id}-title">${html(heading)}</h2>
        <div class="section-content">
          ${body}
        </div>
      </section>`;
}

function renderPage(page, canonical) {
  const { hero, title, description, sections, disclaimer } = page;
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
      <div class="shell">
        <div class="hero-copy">
          <h1>${html(hero.heading)}</h1>
          <p class="tagline">${html(hero.tagline)}</p>
          <div class="hero-intro">
            ${renderItems(hero.intro)}
          </div>
          <div class="hero-actions">
            ${hero.actions.map((action, i) => link(action, i === 0 ? 'button button--primary' : 'button button--secondary')).join('\n            ')}
          </div>
        </div>
      </div>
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
        ${sections.map(section => renderSection(section, disclaimer)).join('\n        ')}
      </article>
    </div>
  </main>
  ${renderSiteFooter()}
</body>
</html>
`;
}

function renderDirectory() {
  const groups = [
    ['products', 'Products'],
    ['use-cases', 'Trading strategies'],
    ['exchanges', 'Exchanges'],
    ['compare', 'Comparisons'],
  ];
  const listings = groups.map(([group, heading]) => {
    const links = pages.filter(page => paths.get(page.canonical).startsWith(`/${group}/`))
      .map(({ canonical, hero }) => `<li><a href=".${paths.get(canonical)}/">${html(hero.heading)}</a></li>`);
    return `<section class="topic" aria-labelledby="${group}-title">
        <h2 id="${group}-title">${heading}</h2>
        <ul>
          ${links.join('\n          ')}
        </ul>
      </section>`;
  });

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#080808">
  <title>Prime Automation Guides</title>
  <link rel="canonical" href="${pagesBase.href}">
  <link rel="stylesheet" href="./assets/aeo.css">
  <link rel="stylesheet" href="./assets/site-chrome.css">
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
  ${renderSiteHeader('./assets')}
  <main id="main-content" tabindex="-1">
    <header class="hero">
      <div class="shell"><h1>Prime Automation Guides</h1></div>
    </header>
    <nav class="shell section topic-grid" aria-label="Guides">
      ${listings.join('\n      ')}
    </nav>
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
  const canonical = new URL(`.${path}/`, pagesBase).href;
  await mkdir(dir, { recursive: true });
  await writeFile(new URL('index.html', dir), renderPage(page, canonical));
}
await writeFile(new URL('index.html', root), renderDirectory());
console.log(`Built ${pages.length} Prime Automation pages.`);
