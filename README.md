# Paradise Bali website: how to update it

## What is in this folder
| File or folder | What it does |
|---|---|
| `index.html` | The website design. You normally never edit this. |
| `content.js` | **All the words, prices, links and photo names. Edit this to update the site.** |
| `images/` | All photos and logos. |
| `downloads/Paradise-Cafe-Menu.pdf` | The café menu people download. Replace with a new PDF of the same name to update it. |
| `robots.txt` | Tells search engines they may read the site. |
| `worker.js`, `wrangler.jsonc`, `.assetsignore` | The sign-up form backend and staff page (see "Sign-up form" below). |

## Everyday updates (with Claude)
1. Open Claude, attach `content.js` and any new photos, and say what to change. Example: "Change the Gold price to Rp 2,500,000" or "Add this photo to Level 3".
2. Put new photos in the `images` folder on GitHub, upload the new `content.js`, and commit.
3. Cloudflare publishes the change automatically in about a minute.

Every section is a slider: add or remove one `{ ... }` line to add or remove a slide.

## Things to fill in
- **Gym manager WhatsApp number** for bookings (reception is already set): `whatsapp` in `content.js`.
- **Social links:** the `socials` list. Replace each `"#"` with the real page address.
- **Google Maps link:** `mapLink`.
- **Payment links:** see below.
- **Reviews:** add real guest quotes to `reviews`.
- **Photos** still missing: calisthenics rig and change rooms (hidden until a photo is added).
- **Prices still missing:** supplements, merch, bike hire.

## Payment links (memberships and bike hire)
1. In your Midtrans or Xendit dashboard, create one payment link per plan (and one per bike hire item). Choose the payment methods you want, such as QRIS, GoPay, OVO, DANA and bank transfer.
2. Paste each link into `payLink: ""` for that plan or hire item in `content.js`. For combo prices, add the link as a third entry: `["Gym + Pilates", "Rp 1,950,000", "https://..."]`.
3. Until a link is added, the "pay" button sends the customer to WhatsApp instead.

## Sign-up form (membership details and photo)
Members tap **Join & pay**, fill in their details, add a photo, then see the payment button. Staff open `yourwebsite/staff`. For each sign-up they can: tap **Mark as paid** once the payment arrives, tap **WhatsApp: confirm** or **Email: confirm** (opens a ready-written message with the plan, start date and gym address to send in one tap), enter the person into Wodify by hand, then tap **delete** so personal data does not pile up.

The form needs a one-time setup in Cloudflare (until then it falls back to sending the details to reception on WhatsApp, and the photo is sent in the chat):
1. Cloudflare dashboard > **Storage & databases > KV** > create a namespace called `paradise-bali-signups`. Copy its ID.
2. Same menu > **R2** > create a bucket called `paradise-bali-photos`.
3. Open `wrangler.jsonc`, replace `PASTE_YOUR_KV_ID_HERE` with the KV ID, and upload it to GitHub together with `worker.js` and `.assetsignore`.
4. In your Cloudflare project > **Settings > Variables and secrets** > add a secret called `STAFF_PASSWORD` with a strong password for staff.
5. Once it is deployed, test: fill in the form yourself, then open `/staff`, sign in (any user name, the password from step 4) and check the entry and photo appear.

This part has been written but not yet tested on your live Cloudflare account. Ask Claude to walk you through it step by step.

### Emails and automatic payments (optional, set up after the basics work)

**Staff email on every new sign-up and every payment.** Uses Resend (resend.com, free plan is enough to start).
1. Make a Resend account, add your website domain and add the DNS records it shows you in Cloudflare.
2. Create a Resend API key. In Cloudflare > **Settings > Variables and secrets** add it as a secret called `RESEND_API_KEY`.
3. In `wrangler.jsonc` set `EMAIL_FROM` (an address on your domain) and `STAFF_EMAIL` (where staff emails go), then upload it to GitHub.

**Automatic "paid" with Xendit** (each customer gets their own payment request for the exact plan price).
1. Open a Xendit business account and finish their verification.
2. In Xendit > Settings > API keys create a key with permission to write Invoices. Add it in Cloudflare as a secret called `XENDIT_SECRET_KEY`.
3. In Xendit > Settings > Callbacks set the **Invoices paid** URL to `https://YOURDOMAIN/api/xendit-callback`. Copy the callback verification token and add it in Cloudflare as a secret called `XENDIT_CALLBACK_TOKEN`.
4. Test with Xendit's test mode first. When a customer pays, the staff page shows "Paid via Xendit", staff get an email, and the customer gets a confirmation email (needs the email setup above).

If any of these are not set, that feature is simply skipped and the form works as before (payLink buttons, WhatsApp fallback and the manual Mark as paid button). Note: the price sent to Xendit comes from the website's form. Staff can see the invoiced amount on the staff page, so check it matches the plan.

Privacy: the form asks for consent and stores only what staff need. Delete entries once they are in Wodify. If you serve customers in other countries, check the privacy rules that apply.

## Uploading to GitHub
Upload: `index.html`, `content.js`, `robots.txt`, `README.md`, `worker.js`, `wrangler.jsonc`, `.assetsignore`, the whole `images` folder and the `downloads` folder.

## Search (SEO)
The page title, description and business details (name, address, hours, phone) are written in `index.html`. If your address or hours change, tell Claude to update them there as well as in `content.js`. Claim your Google Business Profile and ask for Google reviews: this matters most for ranking.
