// Run against production HTML only. No external requests or analytics hits.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const dist = new URL('../dist/', import.meta.url);
test('Knowing God pages use the site GTM container exactly once', () => {
  const pages = readdirSync(new URL('knowing-god/', dist), { recursive: true })
    .filter(path => path.endsWith('.html'));
  assert.ok(pages.includes('index.html'));
  assert.ok(pages.includes('introduction/index.html'));
  assert.ok(pages.some(path => path.startsWith('introduction/') && path !== 'introduction/index.html'));
  for (const page of ['index.html', ...pages.map(path => `knowing-god/${path}`)]) {
    const html = readFileSync(new URL(page, dist), 'utf8');
    const [head, body] = html.split('</head>');
    assert.equal(head.split('www.googletagmanager.com/gtm.js?id=').length - 1, 1, page);
    assert.equal(head.split('GTM-PKJQNCS').length - 1, 1, page);
    assert.equal(body.split('www.googletagmanager.com/ns.html?id=GTM-PKJQNCS').length - 1, 1, page);
  }
});
