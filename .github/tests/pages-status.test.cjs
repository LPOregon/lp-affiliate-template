const assert = require('node:assert/strict');
const { test } = require('node:test');
const { publicationState } = require('../scripts/pages-status.cjs');

const sha = 'configured';
const green = { sha, build: { commit: sha, status: 'built' }, siteReady: true, editorReady: true };
test('verifies only a healthy deployment of the configured commit', () => {
  assert.equal(publicationState(green), 'verified');
  assert.equal(publicationState({ ...green, editorReady: false }), 'deployment');
  assert.equal(publicationState({ ...green, build: { commit: 'previous', status: 'built' } }), 'deployment');
});
test('the homepage probe rejects a stale affiliate name', () => {
  const { homepageMatches } = require('../scripts/pages-status.cjs');
  const previous = '<title>Old Name</title><link href="/news/assets/css/main.css">';
  assert.equal(homepageMatches(previous, '/news/assets/css/main.css', 'New Name'), false);
  assert.equal(homepageMatches(previous, '/news/assets/css/main.css', 'Old Name'), true);
});
test('reports a build error for the configured commit', () => {
  assert.equal(publicationState({ ...green, build: { commit: sha, status: 'errored' } }), 'build-error');
});
test('reports missing Pages permission and pending domain setup', () => {
  assert.equal(publicationState({ ...green, denied: true }), 'permissions');
  assert.equal(publicationState({ ...green, domain: 'site.example.org', domainReady: false }), 'domain');
  assert.equal(publicationState({ ...green, domain: 'site.example.org', domainReady: true }), 'verified');
  assert.equal(publicationState({ ...green, domain: 'site.example.org', domainReady: true, siteReady: false }), 'deployment');
});

test('reports Pages permission denial with affiliate-specific links', async t => {
  const { checkPages } = require('../scripts/pages-status.cjs');
  const originalEnv = { ...process.env };
  Object.assign(process.env, {
    DEFAULT_BRANCH: 'production',
    CONFIGURED_SHA: 'abcdef123456',
    SITE_URL: 'https://acme.github.io/news',
    CUSTOM_DOMAIN: '',
    GITHUB_SERVER_URL: 'https://github.com',
  });
  t.after(() => { process.env = originalEnv; });

  const messages = [];
  const summary = {
    addHeading: text => { messages.push(text); return summary; },
    addRaw: text => { messages.push(text); return summary; },
    write: async () => {},
  };
  const failure = status => Object.assign(new Error('Pages response'), { status });
  const github = { rest: { repos: {
    getPages: async () => { throw failure(404); },
    createPagesSite: async ({ source }) => {
      assert.deepEqual(source, { branch: 'production', path: '/' });
      throw failure(403);
    },
  } } };

  await checkPages({
    github, context: { repo: { owner: 'Acme', repo: 'news' } },
    core: { summary, warning: () => {} },
  });

  const report = messages.join('\n');
  assert.match(report, /Configuration saved at/);
  assert.match(report, /\[View site\]\(https:\/\/acme\.github\.io\/news\/\)/);
  assert.match(report, /\[Edit site\]\(https:\/\/acme\.github\.io\/news\/admin\/\)/);
  const tokenLink = new URL(report.match(/\[Create editor token\]\(([^)]+)\)/)?.[1]);
  assert.equal(tokenLink.origin + tokenLink.pathname, 'https://github.com/settings/personal-access-tokens/new');
  assert.deepEqual([...tokenLink.searchParams], [
    ['name', 'Sveltia CMS editor'],
    ['description', 'Edit Acme/news in Sveltia CMS'],
    ['target_name', 'Acme'],
    ['expires_in', '30'],
    ['contents', 'write'],
  ]);
  assert.match(report, /Only select repositories.*`Acme\/news`/);
  assert.match(report, /github\.com\/Acme\/news\/blob\/production\/docs\/03-cms-auth-setup\.md/);
  assert.match(report, /Publication pending.*github\.com\/Acme\/news\/settings\/pages/);
  assert.match(report, /skyline\.webp.*skyline\.jpg.*headline readability on mobile/);
  assert.match(report, /github\.com\/Acme\/news\/blob\/production\/docs\/04-editing-content\.md#images/);
});

test('requests a new Pages build and checks the homepage and editor at a project path', async t => {
  const { readFileSync } = require('node:fs');
  const { checkPages } = require('../scripts/pages-status.cjs');
  const originalEnv = process.env;
  process.env = {
    ...originalEnv, DEFAULT_BRANCH: 'trunk', CONFIGURED_SHA: 'abcdef123456',
    SITE_URL: 'https://acme.github.io/news', CUSTOM_DOMAIN: '', GITHUB_SERVER_URL: 'https://github.com',
  };
  t.after(() => { process.env = originalEnv; });

  const site = 'https://acme.github.io/news/';
  const responses = {
    [site]: '<title>Home — Podunk Libertarians</title><link rel="stylesheet" href="/news/assets/css/main.css">',
    [site + 'admin/']: '<script src="sveltia-cms.js"></script>',
    [site + 'admin/config.yml']: readFileSync('admin/config.yml', 'utf8'),
  };
  const urls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.redirect, 'error');
    urls.push(url.href);
    return new Response(responses[url.href], { status: responses[url.href] ? 200 : 404 });
  });

  let requested = false;
  const github = { rest: { repos: {
    getPages: async () => ({ data: { build_type: 'legacy', source: { branch: 'trunk', path: '/' } } }),
    getLatestPagesBuild: async () => ({ data: { commit: requested ? 'abcdef123456' : 'previous', status: 'built' } }),
    requestPagesBuild: async () => { requested = true; },
  } } };
  const messages = [];
  const summary = {
    addHeading: () => summary,
    addRaw: text => { messages.push(text); return summary; },
    write: async () => {},
  };
  await checkPages({
    github, context: { repo: { owner: 'Acme', repo: 'news' } },
    core: { summary, warning: message => assert.fail(message) },
  });

  assert.equal(requested, true);
  assert.deepEqual(urls, Object.keys(responses));
  assert.match(messages.join('\n'), /Publication verified/);
});

test('reads a project domain from Pages metadata and falls back to the public owner site', async t => {
  const { pagesDomains } = require('../scripts/pages-status.cjs');
  const originalEnv = process.env;
  process.env = { ...originalEnv, GITHUB_API_URL: 'https://api.github.com' };
  t.after(() => { process.env = originalEnv; });
  const fetchOwner = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, 'https://api.github.com/repos/Acme/Acme.github.io/pages');
    return Response.json({ cname: 'acme.example.org' });
  });
  const context = { repo: { owner: 'Acme', repo: 'news' } };
  let data = { html_url: 'https://inherited.example.org/news/' };
  const github = { rest: { repos: { getPages: async () => {
    if (!data) throw Object.assign(new Error('Pages disabled'), { status: 404 });
    return { data };
  } } } };
  assert.deepEqual(await pagesDomains({ github, context }), { domain: '', ownerDomain: 'inherited.example.org' });
  data = { cname: 'custom.example.org' };
  assert.deepEqual(await pagesDomains({ github, context }), { domain: 'custom.example.org', ownerDomain: '' });
  assert.equal(fetchOwner.mock.callCount(), 0);
  data = null;
  assert.deepEqual(await pagesDomains({ github, context }), { domain: '', ownerDomain: 'acme.example.org' });
  assert.equal(fetchOwner.mock.callCount(), 1);
});
