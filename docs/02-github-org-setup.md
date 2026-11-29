# GitHub Org Setup

This guide walks you through creating a GitHub organization for your affiliate, forking the template, and enabling GitHub Pages. No prior GitHub experience required.

## Step 1: Create a GitHub account

If you don't already have one, sign up at [github.com/signup](https://github.com/signup). It's free.

Use a personal email you'll have access to long-term — not a work email that might go away.

## Step 2: Create a GitHub organization

An organization lets multiple people manage the repo. This is important for succession — if you step down, the next chair can take over without losing the site.

1. Go to [github's create org page](https://github.com/account/organizations/new?plan=free)
2. Choose the **Free** plan
3. Organization name: something like `PodunkLibertarians` or `LP-Podunk` (this appears in your site URL if you don't use a custom domain)
4. Contact email: your affiliate's official email
5. Select "My personal account" when asked who the org belongs to
6. Skip the "Add members" step for now — you can invite people later

## Step 3: Invite co-admins

Don't be the only owner. Invite at least one other trusted officer as an **Owner** so the org survives leadership transitions.

1. Go to your org page → **People** tab → **Invite member**
2. Enter their GitHub username or email
3. Set their role to **Owner**

## Step 4: Fork the template

1. Go to [github.com/LPOregon/lp-affiliate-template](https://github.com/LPOregon/lp-affiliate-template)
2. Click the **Fork** button (top right)
3. Under "Owner," select **your organization** (not your personal account)
4. Repository name: choose something meaningful — e.g. `website`, `podunk-lp-site`, or your domain name like `podunklibertarians.org`
5. Click **Create fork**

You now have your own copy of the template. All your edits happen here — you're not editing the original template.

## Step 5: Enable GitHub Actions

1. In your fork, open the **Actions** tab.
2. Click **I understand my workflows, go ahead and enable them** if prompted.

## Step 6: Run Bootstrap

1. In **Actions**, select **Bootstrap affiliate site** and click **Run workflow**.
2. Select your default branch and enter your affiliate name.
3. Leave the custom hostname blank to use your GitHub Pages address. For a custom domain, enter the hostname alone, such as `news.example.org`.
4. Click **Run workflow**, open the run, and read its summary.

Bootstrap uses your fork's repository and default branch to configure the site and CMS. With GitHub's default address, a repository named `your-org.github.io` publishes at the root. A repository named `website` publishes under `/website/`. A project with its own custom domain publishes at that domain’s root. A project that inherits the organization’s domain keeps its project path.

## Step 7: Open the site and editor

Use **View site** and **Edit site** in the run summary. When publication is pending, follow the instructions for your repository.

- **Permissions or publishing source.** On a fresh fork, GitHub can require an administrator to enable Pages. Ask an administrator to open **Settings → Pages** and select **Deploy from a branch**, your default branch, and **/(root)**.
- **Deployment.** Open the Pages deployment under **Actions**. If no build is running after enabling Pages, a maintainer can push a commit to the publishing branch to start one.
- **Custom domain.** Confirm the hostname under **Settings → Pages → Custom domain**, then configure DNS and wait for HTTPS. [GitHub custom domain instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

Rerun Bootstrap with the same inputs after resolving a pending status. Posts and unrelated settings stay in place. Leaving the hostname blank on a rerun retains the existing custom domain.

Generate your editor token and sign in through **Edit site**. [CMS authentication](03-cms-auth-setup.md).

Before launch, replace both placeholder skyline photo formats and check headline readability on mobile. [Image replacement instructions](04-editing-content.md#images).
