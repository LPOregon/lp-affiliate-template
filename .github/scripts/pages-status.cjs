function publicationState({ sha, build, denied, domain, domainReady, siteReady, editorReady }) {
  if (denied) return 'permissions';
  if (build?.commit === sha && build.status === 'errored') return 'build-error';
  if (domain && !domainReady) return 'domain';
  if (build?.commit === sha && build.status === 'built' && siteReady && editorReady) return 'verified';
  return 'deployment';
}

async function responseText(url) {
  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    return response.ok ? await response.text() : '';
  } catch {
    return '';
  }
}

function homepageMatches(home, css, escapedTitle) {
  const title = home.match(/<title>([^<]*)<\/title>/)?.[1];
  return home.includes(`href="${css}"`) &&
    (title === escapedTitle || title?.endsWith(` — ${escapedTitle}`) === true);
}

async function pagesDomains({ github, context }) {
  const { owner, repo } = context.repo;
  let pages;
  try {
    pages = (await github.rest.repos.getPages(context.repo)).data;
  } catch (error) {
    if (error.status !== 404) throw error;
  }

  const ownerRepo = `${owner}.github.io`;
  if (pages?.cname || ownerRepo.toLowerCase() === repo.toLowerCase()) {
    return { domain: pages?.cname ?? '', ownerDomain: '' };
  }
  if (pages?.html_url?.startsWith('https://')) {
    const url = new URL(pages.html_url);
    if (url.pathname.replace(/\/$/, '') === `/${repo}` && url.hostname !== ownerRepo.toLowerCase()) {
      return { domain: '', ownerDomain: url.hostname };
    }
  }

  // A new project site can inherit the owner's public Pages domain before it is enabled.
  const endpoint = `${process.env.GITHUB_API_URL}/repos/${owner}/${ownerRepo}/pages`;
  const body = await responseText(endpoint);
  return { domain: '', ownerDomain: body ? JSON.parse(body).cname ?? '' : '' };
}

async function checkPages({ github, context, core }) {
  const fs = require('node:fs');
  const { execFileSync } = require('node:child_process');
  const repo = context.repo;
  const branch = process.env.DEFAULT_BRANCH;
  const { CONFIGURED_SHA: sha, SITE_URL: siteUrl, CUSTOM_DOMAIN: domain } = process.env;
  const repoUrl = `${process.env.GITHUB_SERVER_URL}/${repo.owner}/${repo.repo}`;
  const pagesLink = `[Settings → Pages](${repoUrl}/settings/pages)`;
  const source = `Deploy from a branch → \`${branch}\` → \`/(root)\``;
  const domainInstructions = domain
    ? `Confirm \`${domain}\` in ${pagesLink}, then configure DNS and wait for HTTPS. [Custom domain instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)`
    : '';
  const summary = core.summary.addHeading('GitHub Pages', 2);
  if (sha) {
    const editUrl = `${siteUrl}/admin/`;
    const tokenParams = new URLSearchParams({
      name: 'Sveltia CMS editor',
      description: `Edit ${repo.owner}/${repo.repo} in Sveltia CMS`,
      target_name: repo.owner,
      expires_in: '30',
      contents: 'write',
    });
    const tokenUrl = `https://github.com/settings/personal-access-tokens/new?${tokenParams}`;
    const authGuide = `${repoUrl}/blob/${encodeURIComponent(branch)}/docs/03-cms-auth-setup.md`;
    summary.addRaw(`Configuration saved at [${sha.slice(0, 7)}](${repoUrl}/commit/${sha}).`, true)
      .addRaw(`[View site](${siteUrl}/) · [Edit site](${editUrl})`, true)
      .addRaw(`[Create editor token](${tokenUrl}) · Choose **Only select repositories**, then select only \`${repo.owner}/${repo.repo}\`. [Sign-in, approval, and renewal](${authGuide})`, true)
      .addRaw(`Pre-launch: replace both \`skyline.webp\` and \`skyline.jpg\` and check headline readability on mobile. [Photo instructions](${repoUrl}/blob/${encodeURIComponent(branch)}/docs/04-editing-content.md#images)`, true);
  }

  async function optional(request) {
    try {
      return (await request()).data;
    } catch (error) {
      if (error.status !== 404) throw error;
    }
  }

  try {
    let pages = await optional(() => github.rest.repos.getPages(repo));
    if (!pages) {
      try {
        pages = (await github.rest.repos.createPagesSite({
          ...repo, build_type: 'legacy', source: { branch, path: '/' },
        })).data;
      } catch (error) {
        if (error.status !== 409) throw error;
        pages = (await github.rest.repos.getPages(repo)).data;
      }
    }
    if (pages.build_type === 'workflow' || pages.source?.branch !== branch || pages.source?.path !== '/') {
      summary.addRaw(`Publication pending. Review the existing source in ${pagesLink}. This setup uses ${source}.`, true);
      return;
    }
    if (!sha) {
      summary.addRaw(`Pages source configured. See ${pagesLink} for publication status.`, true);
      return;
    }
    if (domain && !pages.cname) {
      try {
        await github.rest.repos.updateInformationAboutPagesSite({ ...repo, cname: domain });
      } catch (error) {
        core.warning(`Could not register custom domain: ${error.message}`);
      }
    }

    let build = await optional(() => github.rest.repos.getLatestPagesBuild(repo));
    if (build?.commit !== sha || !['built', 'building', 'queued'].includes(build.status)) {
      await github.rest.repos.requestPagesBuild(repo);
    }

    const homepage = new URL(`${siteUrl}/`);
    const expectedCss = `${homepage.pathname}assets/css/main.css`;
    const expectedConfig = fs.readFileSync('admin/config.yml', 'utf8');
    const escapedTitle = execFileSync('ruby', [
      '-rpsych', '-rcgi', '-e', 'print CGI.escapeHTML(Psych.safe_load_file("_config.yml").fetch("title"))',
    ], { encoding: 'utf8' });
    const deadline = Date.now() + 100_000;
    let state;
    do {
      build = await optional(() => github.rest.repos.getLatestPagesBuild(repo));
      const built = build?.commit === sha && build.status === 'built';
      let registered = !domain;
      if (domain) {
        pages = (await github.rest.repos.getPages(repo)).data;
        registered = pages.cname?.toLowerCase() === domain;
      }
      const [home, editor, config] = built && registered
        ? await Promise.all([
            responseText(homepage),
            responseText(new URL('admin/', homepage)),
            responseText(new URL('admin/config.yml', homepage)),
          ])
        : ['', '', ''];
      state = publicationState({
        sha, build, domain, domainReady: registered && (!built || Boolean(home || editor)),
        siteReady: homepageMatches(home, expectedCss, escapedTitle),
        editorReady: editor.includes('sveltia-cms.js') && config === expectedConfig,
      });
      if (state === 'verified' || state === 'build-error') break;
      await new Promise(resolve => setTimeout(resolve, 5000));
    } while (Date.now() < deadline);

    if (state === 'verified') {
      summary.addRaw('Publication verified. The homepage and editor are available over HTTPS.', true);
    } else if (state === 'domain') {
      summary.addRaw(`Publication pending. ${domainInstructions}`, true);
    } else {
      const actions = `[Actions](${repoUrl}/actions)`;
      summary.addRaw(state === 'build-error'
        ? `The Pages build failed. Open the Pages deployment in ${actions} for the build error.`
        : `Publication pending. Check the Pages deployment in ${actions}, then reopen the site and editor.`, true);
    }
  } catch (error) {
    if (publicationState({ sha, denied: [401, 403, 404].includes(error.status) }) === 'permissions') {
      summary.addRaw(`Publication pending. Ask a repository administrator to open ${pagesLink} and select ${source}. If the source is already configured, push a commit from a maintainer account to start a Pages build.`, true);
    } else {
      summary.addRaw(`Publication pending. Check ${pagesLink} and [Actions](${repoUrl}/actions) for deployment status.`, true);
    }
    if (domainInstructions) summary.addRaw(domainInstructions, true);
    core.warning(`Pages operation failed: ${error.message}`);
  } finally {
    await summary.write();
  }
}

module.exports = { publicationState, checkPages, homepageMatches, pagesDomains };
