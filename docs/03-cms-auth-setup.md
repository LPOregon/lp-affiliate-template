# CMS Authentication Setup

Each officer signs in to Sveltia CMS with a fine-grained GitHub personal access token from their own account. For an organization-owned site, ask an administrator to add you as an organization member and grant write access to the website repository. For a personally owned repository, only the owner can use this flow. Use an organization-owned repository for multiple editors. [GitHub token limitations](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#fine-grained-personal-access-tokens-limitations)

## Create an editor token

Open **Create editor token** in the Bootstrap run's **GitHub Pages** summary. The link fills in the name, description, resource owner, 30-day expiration, and Contents permission. GitHub may apply a shorter expiration under your organization's policy.

In GitHub, choose **Only select repositories** and select the single website repository named beside the link. Confirm the resource owner and permissions against the manual steps below before clicking **Generate token**.

Copy the token into a password manager when GitHub displays it. Enter it only in your affiliate's CMS sign-in prompt. Keep the token value out of URLs, logs, workflow inputs, and repository files. Each officer keeps their token private.

### Enter the settings manually

If the link is unavailable or GitHub leaves a field blank, open GitHub's [new fine-grained token form](https://github.com/settings/personal-access-tokens/new) and use these settings. The website repository's `OWNER/REPO` also appears under `backend.repo` in `admin/config.yml`.

1. Give the token a name such as `Sveltia CMS editor`. Set expiration to 30 days or a shorter period required by the organization. The description is optional.
2. Set **Resource owner** to `OWNER`, the account or organization that owns the website repository.
3. Under **Repository access**, choose **Only select repositories** and select `REPO` only.
4. Under **Repository permissions**, set **Contents** to **Read and write**. GitHub adds **Metadata** with **Read-only** access automatically. Leave all other permissions unset.
5. Click **Generate token** and store the value as above.

If the owner or repository is missing from the form, check that you're signed in to the correct GitHub account. For an organization-owned site, ask an organization owner to check your membership, repository access, and the organization's fine-grained token policy.

### If GitHub shows Pending

Ask an organization owner to review the request under the organization's **Settings → Personal access tokens → Pending requests**. Give them the token name and repository so they can find it. Wait for GitHub's approval notification before using the token to save edits. [GitHub's approval instructions](https://docs.github.com/en/organizations/managing-programmatic-access-to-your-organization/managing-requests-for-personal-access-tokens-in-your-organization)

## Sign in and save an edit

1. Open **Edit site** from the Bootstrap summary once the site's HTTPS deployment is ready. You can also add `/admin/` to the end of the published site address, including any repository path. For example, `https://your-org.github.io/your-repo/admin/`.
2. Select **Sign In Using Access Token**, paste your token, and click **Sign In**.
3. Save an edit and confirm the change appears on the affiliate repository's default branch.

The browser remembers your sign-in on that device. See [Editing Content](04-editing-content.md) for how to make and publish changes.

## Renew your token

Before the current token expires, use **Create editor token** again or follow the manual steps. Give the replacement a distinct name, such as `Sveltia CMS editor Nov 2026`, and select the same single repository and permissions. If GitHub requires approval, wait for it while your current token is still valid.

Sign out of the CMS, then open **Edit site** and sign in with the replacement token. After confirming you can save an edit, delete the old editor token from your [GitHub fine-grained token settings](https://github.com/settings/tokens?type=beta). Sign in with the replacement on any other devices you use for editing.

## Troubleshooting

- **Not Found or Bad credentials.** Check that `admin/config.yml` points to the affiliate repository and that your token is current, approved if required, and scoped to that repository.
- **Sign-in works but saving fails.** Check that your GitHub account has write access and that the token has **Contents → Read and write**.
- **The CMS loads but shows no content.** Check that `admin/config.yml` uses the repository's default branch.
