function prerender({ page, html, readComponent, runComponent }) {
  const origin = 'https://wingfoildahab.com';
  const url = new URL('/' + page.replace(/index\.html$/, ''), origin);
  const isRussian = /<html\s+lang="ru"/i.test(html);
  const sources = [...html.matchAll(/<script src="[^"]*\/components\/([^"?]+)(?:\?[^"]*)?"/g)];
  for (const [, name] of sources) {
    if (/^(?:analytics|lead-form)\.js$/.test(name)) continue;
    const source = readComponent(name);
    const id = source.match(/document\.getElementById\(['"]([^'"]+)['"]\)/)?.[1];
    if (!id) throw new Error('Missing mount ID in ' + name);

    const packages = /^(?:en-)?packages\.js$/.test(name);
    const captureComplete = {};
    const element = { addEventListener() {}, querySelectorAll: () => [] };
    const grid = { ...element, innerHTML: '' };
    let markup;
    const mount = {
      ...element,
      dataset: {},
      set innerHTML(value) {
        markup = value;
        if (!packages) throw captureComplete;
      },
      querySelector: selector => selector === '.packages-grid' ? grid : element,
    };
    const document = {
      baseURI: url.href,
      currentScript: { src: origin + '/components/' + name },
      documentElement: { lang: isRussian ? 'ru' : 'en' },
      getElementById: target => {
        if (target === id) return mount;
        return html.includes('id="' + target + '"') ? element : null;
      },
      addEventListener() {},
    };
    try {
      runComponent(source, { document, location: url, URL });
    } catch (error) {
      if (error !== captureComplete) throw new Error('Could not render ' + name, { cause: error });
    }
    if (!markup) throw new Error('Missing markup in ' + name);
    if (packages) {
      if (!grid.innerHTML) throw new Error('Missing packages in ' + name);
      markup = markup.replace('<div class="packages-grid"></div>', '<div class="packages-grid">' + grid.innerHTML + '</div>');
    }

    // With scripts off, booking links still reach the station without submitting a form.
    const bookingLink = isRussian ? 'Написать в WhatsApp' : 'Message us on WhatsApp';
    markup = markup.replace(/<form\b[^>]*>[\s\S]*?<\/form>/gi,
      '<p><a href="https://wa.me/201151015941">' + bookingLink + '</a></p>');
    const start = '<!-- prerender:' + id + ' -->';
    const end = '<!-- /prerender:' + id + ' -->';
    const empty = '<div id="' + id + '"></div>';
    const existingStart = html.indexOf(start);
    if (existingStart !== -1) {
      const existingEnd = html.indexOf(end, existingStart);
      if (existingEnd === -1) throw new Error('Unclosed snapshot for ' + id);
      html = html.slice(0, existingStart) + start + markup.trim() + html.slice(existingEnd);
    } else {
      if (!html.includes(empty)) throw new Error('Missing ' + id + ' on ' + page);
      html = html.replace(empty, () => '<div id="' + id + '">' + start + markup.trim() + end + '</div>');
    }
  }
  return html;
}

const { readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');

const root = resolve(__dirname, '..');
const pages = [
  'index.html', 'ru/index.html',
  'equipment/index.html', 'equipment-ru/index.html',
  'organizers/index.html', 'organizers-ru/index.html',
];
const check = process.argv.includes('--check');

for (const page of pages) {
  const path = resolve(root, page);
  const html = readFileSync(path, 'utf8');
  const rendered = prerender({
    page, html,
    readComponent: name => readFileSync(resolve(root, 'components', name), 'utf8'),
    runComponent: (source, globals) => runInNewContext(source, globals, { timeout: 1000 }),
  });
  if (check && rendered !== html) throw new Error('Snapshot needs updating: ' + page);
  if (!check && rendered !== html) writeFileSync(path, rendered, 'utf8');
}
