# 04 — Editing Content

Once you're logged into the CMS at `/admin/`, you can update your affiliate's content without touching any code. This guide covers what you can edit through the CMS and what requires a direct edit on GitHub.

---

## How the CMS Works

The CMS saves your changes as files in your GitHub repository. After you click **Save**, the site rebuilds automatically — this takes about 60 seconds. Refresh your live site after that wait to see your changes.

**Publish vs. Save:** When editing a News post, you'll see a **Publish** button. For Site Settings, Officers, Meeting, and Resources, use the **Save** button — there's no draft/publish distinction for those.

---

## Logging In

1. Go to `https://your-site-url/admin/` (include the trailing slash)
2. Click the small arrow (▾) next to "Sign in with GitHub"
3. Select **Sign in with personal access token**
4. Paste your token and click Sign In

---

## What You Can Edit in the CMS

The CMS handles content that changes regularly: the hero subheadline, officers, meeting details (including Luma RSVP fields), resources, and news posts.

### Hero Subheadline

**In the CMS sidebar, click "Site Settings."**

- **Hero subheadline** — The line of text shown below the main headline in the hero section, and again in the footer. e.g. "A Libertarian Party of Oregon Affiliate"

---

### Officers

**In the CMS sidebar, click "Site Settings," then scroll to Officers.**

Each entry has:
- **Name** — Officer's full name
- **Role** — Their title, e.g. "Chair", "Treasurer", "Secretary"

To add an officer: click **Add Officers**
To remove an officer: open their entry and click the delete (trash) icon
To reorder: drag the entries using the handle on the left

---

### Meeting Details

**In the CMS sidebar, click "Site Settings," then scroll to Meeting.**

- **Location name** — Venue name, e.g. "Jerkwater Brewing Co."
- **Address** — Full street address
- **Time** — e.g. "6:00 PM"
- **Schedule** — e.g. "First Thursday of every month"
- **Notes** — Any additional information for attendees
- **Luma event ID** — If you use Luma for RSVPs, paste the event ID here (the `evt-…` portion of your event URL). This enables the Luma RSVP popup — attendees can register without leaving your site. Leave blank if you're not using Luma.
- **Next event date** — Optional. When set (e.g. "April 3, 2025"), the next meeting date is displayed prominently on the meeting card. Update this each month after your event recurs.
- **Luma calendar URL** — Your Luma calendar or profile page (e.g. `https://lu.ma/your-handle`). When set, a "See all upcoming events" link appears below the RSVP button. Only shown if a Luma event ID is also set.
- **RSVP URL** — Eventbrite or other RSVP page URL. Used only if Luma event ID is blank. For Eventbrite, your organizer page URL (`eventbrite.com/o/your-org`) is better than a per-event URL — it always shows current events without needing a monthly update.

---

### Resources

**In the CMS sidebar, click "Site Settings," then scroll to Resources.**

The Resources section is an external links grid on the homepage. Each entry has:
- **Name** — Display name for the link
- **URL** — Full URL
- **Description** — One or two sentence description shown below the name

To add a resource: click **Add Resources**
To remove one: click the delete icon on the entry

Suggested resources to include: Mises Institute, LP Wiki, Institute for Justice, Reason Magazine, Foundation for Economic Education (FEE).

---

### News Posts

**In the CMS sidebar, click "Posts."**

#### Writing a new post
1. Click **New Posts**
2. Enter a **Title**
3. Set the **Date** (defaults to today)
4. Write your content in the body area — use the formatting toolbar for headers, bold, links, and lists
5. Click **Publish** when ready

The post will appear on the homepage (three most recent shown) and on the `/news` archive page.

#### Editing or deleting a post
1. Click **Posts** in the sidebar
2. Click the post you want to edit
3. Make changes and click **Save**, or click **Delete** to remove it

#### A note on post dates
Posts are sorted by date, newest first. If you need to re-sort posts, you can change the date field. Future-dated posts will not appear until that date.

#### Example post topics
- Candidate announcements
- Event recaps
- Endorsements or policy statements
- Officer election results

---

## What Requires a Direct GitHub Edit

The following settings are in `_config.yml` and are not exposed in the CMS. You'll set most of these once when you first set up the site and rarely need to change them afterward.

To edit `_config.yml`:
1. Go to your repo on GitHub
2. Click on `_config.yml`
3. Click the pencil icon to edit
4. Make your changes and commit

### Identity
- `title` — Your affiliate name, e.g. "Podunk Libertarians"
- `description` — A short description for search engines, e.g. "The Libertarian Party affiliate serving Jerkwater and Unincorporated Podunk"
- `email` — Your affiliate's contact email
- `geography` — Shown in the About section, e.g. "Jerkwater and Unincorporated Podunk"
- `paid_for_by` — Legal disclaimer shown in the footer, e.g. "Paid for by the Podunk Libertarians PAC"

### URLs
- `url` — Your GitHub Pages URL or custom domain, e.g. `https://your-org.github.io`
- `baseurl` — Your repo name, e.g. `/your-repo-name` (use `""` if you have a custom domain)

### Social Links
- `twitter` — Full URL to your Twitter/X profile
- `facebook` — Full URL to your Facebook page
- `instagram` — Full URL to your Instagram profile
- `facebook_group` — Full URL to your Facebook group (if applicable)

### Party Links
- `lp_national` — LP national URL (default: `https://www.lp.org`)
- `lp_state` — Your state LP's URL
- `state_party_name` — Your state LP's name, e.g. "LP Oregon"

### Donation & Mailing List
- `anedot_url` — Your Anedot or other donation processor URL

**Mailing list — choose one approach, leave the other blank:**
- `brevo_embed_url` — Brevo only. Embeds a signup form directly on the page via iframe. To get this URL: in your Brevo account go to Contacts → Forms → your form → Share → copy the Iframe code → paste only the URL from the `src="..."` attribute. Leave blank if you're not using Brevo.
- `mailing_list_url` — A link to an external signup page. Used when `brevo_embed_url` is blank — shows a "Get Involved" button in the hero that opens the page in a new tab. Use this for Mailchimp, Google Forms, or any other service. Note: Mailchimp's embedded forms use a custom HTML/JS snippet that cannot be iframed; a link to your Mailchimp signup page is the correct approach.

If both are blank, the Get Involved button does not appear.

### Analytics (optional)
- `goatcounter_code` — Your GoatCounter site code for privacy-friendly visitor analytics. GoatCounter is free, requires no cookies, and needs no consent banner. Sign up at [goatcounter.com](https://www.goatcounter.com), then enter your site code here — that's the subdomain portion of your GoatCounter URL (e.g. `podunklp` if your URL is `podunklp.goatcounter.com`). Leave blank to disable analytics entirely.

If your site is already proxied through Cloudflare, you can use Cloudflare Analytics instead — it requires no changes to the template, as tracking is handled at the DNS layer.

### Images

Replace the logo or homepage background photo directly in GitHub.

1. Prepare your files:
   - Logo: save as `logo.png`. PNG format with transparent background is required. Use the template logo’s 316 × 100 proportions for a similar fit.
   - For the homepage photo, choose a local landscape you have permission to publish. Aim for 1920 × 695 pixels (the placeholder size) and keep the main subject near the center so it survives a narrow crop. Export the same crop twice, as `skyline.webp` and `skyline.jpg`. Browsers that support WebP display that version first.
2. In your repo, navigate to `assets/images/`
3. Click **Add file → Upload files**
4. Upload your images — GitHub will replace the existing files if the names match
5. Commit the changes. After the site rebuilds, open the homepage on a phone and a desktop. Check that the new photo appears, the subject is recognizable, and the headline is easy to read over it.

---

## After Saving

After clicking Save or Publish in the CMS, or committing a change directly on GitHub:

1. GitHub Actions automatically rebuilds your site (~60 seconds)
2. Refresh your live site to see the update

You can watch the rebuild status at:
```
https://github.com/your-org/your-repo/actions
```
A green checkmark means the build succeeded. A red X means something went wrong — click into the failed run to see the error.

---

**Next:** [05 — Troubleshooting](05-troubleshooting.md)
