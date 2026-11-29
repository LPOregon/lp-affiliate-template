# Affiliate Bootstrap Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for native execution. Check off steps as verified.

**Goal:** A maintainer enables Actions, enters an affiliate name and optional domain once, and gets an accurate result with links to the site and editor.

**Architecture:** Extend manual Bootstrap to validate and commit configuration on the repository’s default branch. Reuse Setup Check against that commit. Keep branch-based Jekyll publication so subsequent Sveltia CMS commits use the existing publishing path.

**Tech stack:** GitHub Actions, Octokit via the existing pinned github-script action, Ruby/Psych, Jekyll and Sveltia CMS.

**Spec:** [Issue 38 and pre-launch requirement](https://github.com/LPOregon/lp-affiliate-template/issues/38).

## Global constraints

Validate before any repository or Pages mutation. Preserve posts, other edits and unrelated settings on first run and reruns. Use the fork’s metadata for every branch, repository and documentation link. Keep editor credentials in the editor. Keep optional repository settings independent of setup success.

## Review focus

| Condition | Required result | Verification |
|---|---|---|
| Non-main default branch or dispatch from another branch | Configure only the default branch using its trusted workflow | Task 2 |
| Quoted display name or malformed hostname | Exact scalar round trip or zero writes | Task 1 |
| Rerun after CMS or administrator edits | Identical content survives, no empty commit | Tasks 1 and 3 |
| Existing, inaccessible or stale Pages deployment | Actionable status tied to configured revision | Task 2 |
| Pending custom DNS or TLS | Configuration succeeds, publication remains pending | Tasks 2 and 3 |

### Task 1 — Configure the tracked files

**Files:** Create `.github/scripts/configure-affiliate.rb` and `.github/tests/configure_affiliate_test.rb`. Operate on the checkout’s `_config.yml`, `admin/config.yml` and optional root `CNAME`.

**Interface:** Run `ruby .github/scripts/configure-affiliate.rb` from the checkout with environment variables `AFFILIATE_NAME`, `CUSTOM_DOMAIN`, `GITHUB_REPOSITORY` and `DEFAULT_BRANCH`. Exit nonzero on invalid input or ambiguous configuration.

- [x] Write temporary-directory Minitest fixtures using the repository configs. For owner Acme and branch trunk assert these exact values:

  | Repository | Domain | Jekyll url | baseurl |
  |---|---|---|---|
  | Acme/news | blank | https://acme.github.io | /news |
  | Acme/Acme.github.io | blank | https://acme.github.io | empty |
  | Acme/news | news.example.org | https://news.example.org | empty |

  In every case assert parsed title equals the submitted name, CMS backend repo equals the full repository and branch equals trunk. Test a name containing quotes, a colon and shell punctuation. Reject whitespace-only names, control characters, schemes, paths, ports and invalid DNS labels. Assert all original bytes survive rejection, including malformed or duplicate target keys in either config.
- [x] Run `ruby .github/tests/configure_affiliate_test.rb`. Confirm failures identify missing configurator behavior.
- [x] Implement targeted scalar replacement with Psych source positions and YAML-safe scalar encoding. Parse and validate both outputs before writing either. Preserve comments, non-target keys and CMS collections. For an explicit domain normalize hostname case and set CNAME. On blank input retain an existing valid CNAME. If Pages already reports a domain, pass it as the effective domain when input and CNAME are blank. Surface conflicting existing domain sources for resolution before writes.
- [x] Run the same test command. Include an identical rerun after editing CMS collections and adding a post. Assert byte-identical checkout after rerun. Expect zero failures.

### Task 2 — Run setup and report publication

**Files:** Modify `.github/workflows/bootstrap.yml` and `.github/workflows/setup-check.yml`. Extract Pages result classification into `.github/scripts/pages-status.cjs` with tests in `.github/tests/pages-status.test.cjs`.

**Interface:** Bootstrap supplies the repository default branch and resulting commit SHA to Setup Check via `workflow_call`. Preserve independent push/manual entry points. Return publication state and remediation in the run summary.

- [x] Test the status classifier with recorded-shape fixtures. Verify matched built SHA plus healthy site/editor yields verified, old built SHA yields pending, build error links to build details, denied API access links to the relevant settings, and pending DNS/TLS identifies the domain even with a successful build. Run `node --test .github/tests/pages-status.test.cjs` and confirm the missing classifier fails.
- [x] Add required string `affiliate_name` and optional `custom_domain` to workflow_dispatch. Reject a dispatch outside the default branch before privileged work. Check out its current tip explicitly, pass inputs via environment variables and run Task 1. Stage only managed paths, commit once if changed, push without force. A concurrent update or protected branch must produce a recovery instruction and leave the remote branch intact. Serialize Bootstrap runs without cancelling one mid-push.
- [x] Remove invalid workflow permission `administration: write`. Keep contents write in the configuration job and grant Pages write for Pages operations. Keep optional Dependabot, wiki, auto-merge and homepage operations best effort with manual settings links on denial. Use the computed site address for homepage. Task 3 verifies actual repository policy on the fork.
- [x] Call Setup Check after a successful push or no-op. Check out the resulting SHA, validate parsed CMS repo **and branch**, preserve content-placeholder checks, and compare URL/base path to expected values instead of template substrings. Replace main-only push filtering with a default-branch job guard. Use the actual default branch in all guidance.
- [x] Read Pages settings, enable branch publication from the default branch and root when permitted, and respect conflicting existing publishing sources by reporting the required change. On denied creation, link directly to Settings → Pages with branch and folder. Confirm custom domain registration in Pages. Explicitly request a Pages build for a configured but unpublished revision. Poll for up to two minutes for a successful matching build and HTTPS responses for the intended homepage and editor, checking expected page content and origin. Verify public admin/config.yml points at this fork and branch. On timeout retain configuration success and link to deployment, domain or permission steps. GitHub documents both the [build endpoint and permissions](https://docs.github.com/en/rest/pages/pages) and [workflow-token push behavior](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
- [x] Label **View site** and **Edit site** with their full deployment paths. Include the affiliate-repository link to `docs/04-editing-content.md#images` and ask the administrator to replace both `skyline.webp` and `skyline.jpg` and check headline readability on mobile. Keep this task visible when publication is pending.
- [x] Run `actionlint .github/workflows/{bootstrap,setup-check}.yml`, both test commands and `JEKYLL_ENV=production bundle exec jekyll build`. Expect clean workflows, passing tests and a built site.

### Task 3 — Prove the maintainer workflow and revise the quick start

**Files:** Update `README.md`, `docs/01-getting-started.md` and `docs/02-github-org-setup.md`. Reuse `docs/03-cms-auth-setup.md` for editor sign-in.

**Interface:** Use a disposable public fork carrying the implementation. Use a maintainer account with access to that fork and an editor credential scoped to it.

- [x] Enable Actions on the fork. With a non-main default branch, dispatch Bootstrap through GitHub with a name and blank domain. Record run URL, configured SHA, public URL and editor URL. Open both links, follow navigation and confirm assets load under the project prefix.
- [x] Sign in through the public editor, publish a uniquely titled post, open it from public News and record its URL and commit. Change an unrelated setting and page copy. Record the head, rerun Bootstrap with identical inputs, then run `git fetch origin` and `git diff --exit-code "$before" "origin/$default_branch"` on the fork. Expect exit 0, unchanged head and a still-readable public post.
- [x] Exercise owner.github.io root routing in a disposable owner site or a local root build. For local coverage run `bundle exec jekyll serve --baseurl ''` and then `bundle exec jekyll serve --baseurl /news-site` in sequence. Open home, News, a post and admin under each prefix and check CSS, photo and editor config requests. Record which topology was verified live.
- [x] On the disposable fork, test a reserved example hostname with DNS pending. Confirm the summary distinguishes the saved configuration from pending publication, names the DNS/TLS follow-up, and includes the photo instructions. Exercise denied Pages setup on the disposable repository and follow its recovery link. Record observed outcomes without credentials.
- [x] Update the quick start from the verified sequence. Remove instructions to disable Bootstrap after setup, replace manual edits to managed keys, retain CMS authentication and customization steps, and explain reruns and pending statuses. Verify every quick-start link on the fork.
- [x] Run `git diff --check` and Task 2 checks again. Obtain the requested read-only implementation review one model tier above the coding model, address findings and rerun affected checks. Suggested commit message: `Set up and verify affiliate sites from Bootstrap`.

Execution evidence: Both root and project-path production builds and localhost HTTP checks passed. Setup Check was exercised with matching settings and an incorrect default branch. The read-only Astra review led to checks for stale homepage content, URL drift, and inherited owner domains, plus updated branch and base path guidance. Disposable fork approval was received. Bootstrap configured the non-main `production` branch. GitHub denied Pages creation to the workflow token on the fresh fork, and the documented maintainer step enabled branch publication. The [first run](https://github.com/SatanicMechanic/lp-affiliate-issue-38-acceptance/actions/runs/46268037382) and [publication run](https://github.com/SatanicMechanic/lp-affiliate-issue-38-acceptance/actions/runs/46268096905) record the two paths.

Sveltia published the [test post](https://satanicmechanic.github.io/lp-affiliate-issue-38-acceptance/2026/11/28/issue-38-cms-acceptance-46268096905.html) at commit `9e0e76d`. The [same-input rerun](https://github.com/SatanicMechanic/lp-affiliate-issue-38-acceptance/actions/runs/46268551108) left `production` at `0373ef3`, preserving the post, the separate settings change and page edit. Sveltia browser testing used a temporary credential adapter that confined GitHub access to the test fork. Root routing was verified locally, and project routing was also verified on GitHub Pages.

The [pending-domain run](https://github.com/SatanicMechanic/lp-affiliate-issue-38-acceptance/actions/runs/46268613081) saved and built `f7e254c`. GitHub Pages registered the reserved example hostname and reported no HTTPS certificate. A read-only replay of the summary generator against that deployed revision produced the pending DNS and HTTPS instructions, the site and editor links, and the pre-launch photo instructions.

The disposable fork's original Pages URL was restored at `32dbb5f`. The [invalid-input run](https://github.com/SatanicMechanic/lp-affiliate-issue-38-acceptance/actions/runs/46268888132) failed as expected and left the branch head unchanged. The restored homepage, editor and CMS test post each returned HTTP 200.
