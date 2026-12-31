# Mahesh Communications — complete website source

**Website domain:** https://maheshcommunications.in  
**Dedicated Supabase project:** https://rvjctnyeqjruagyjcqia.supabase.co  
**Admin route:** /admin

The existing customer website design, service catalogue, enquiry form, order tracking, and admin/staff workflow are retained. This version adds only:
- Admin-only new enquiry notification bell, unread count, date/time (IST), open enquiry, and mark read/all read.
- Admin-only download of received enquiries as PDF. For non-Latin names that the standard PDF font cannot faithfully represent, the private report opens a print view; choose Print / Save PDF to retain spelling.
- Supabase database and Edge Function setup, plus local SEO and deployment configuration. No new payment gateway, attendance, staff management, or SMS functionality.

## 1. Push the complete folder to GitHub

Extract this ZIP, create a new **private** GitHub repository, then upload the contents of this folder. Keep the old repository until the new deployment works. Do not upload any real customer records, passwords, database URLs with credentials, .env files, or node_modules. The provided ZIP contains no account passwords, API secrets, or customer data.

## 2. Supabase database and backend

The dedicated project named Mahesh Communications has been created. Do not connect to another company's database. Its private schema is `mahesh`, and contains the original seven tables including notification reads, with RLS enabled and no anonymous/customer direct table access.

- Dashboard: https://supabase.com/dashboard/project/rvjctnyeqjruagyjcqia
- SQL files: `supabase/schema.sql` and `supabase/runtime-role.sql`. Both are provided for reproducibility; the database schema and limited runtime role are already provisioned in the dedicated project. Do not run them on VIBRAHH or another project's database.
- Backend function: `supabase/functions/mahesh-api/index.ts`; its API is https://rvjctnyeqjruagyjcqia.supabase.co/functions/v1/mahesh-api .
- Usernames: `admin` (Mahesh) and `staff1` (Staff One). The owner-supplied passwords are stored as salted scrypt verifiers in Supabase, not in this archive. Login uses the existing private HttpOnly session/CSRF checks, not public Supabase Auth sign-up. No demo credentials are enabled.

If the backend needs redeployment, use the Supabase CLI (check `supabase functions deploy --help` for the installed CLI version). From the project root, link to the dedicated project and deploy `mahesh-api`. The function uses its own authentication and public enquiry/opaque tracking endpoints, so it is configured with gateway JWT verification disabled; admin and staff operations remain protected by session, CSRF, role and database restrictions. It uses the private automatically configured Supabase database URL and changes to the restricted runtime role for each transaction. No secret or service-role key belongs in the frontend.

The default allowed origin is `https://maheshcommunications.in`. To test on a different HTTPS hosting URL, set `MAHESH_PUBLIC_ORIGIN` to that exact URL in Supabase function secrets, then change it to the final domain when ready. Do not use a wildcard origin. If creating a fresh database, provision two password hashes privately using `scripts/provision-accounts.cjs`; do not put passwords in GitHub.

## 3. Host the frontend (separate from Supabase; no Render backend)

The provided `netlify.toml` builds and publishes only `dist/`, never the source root. Connect the new GitHub repository in the chosen static host. Netlify build settings are:
- Build command: `node scripts/build-static.cjs`
- Publish directory: `dist`
- MAHESH_SUPABASE_URL: `https://rvjctnyeqjruagyjcqia.supabase.co`
- MAHESH_PUBLIC_ORIGIN: `https://maheshcommunications.in`
- MAHESH_INDEXABLE: `yes` only on the verified production domain; otherwise keep off.

The build creates the same-origin /api/* proxy to Supabase and /admin route. This is required for the original HttpOnly admin session mechanism. Confirm the host forwards cookies, Origin and CSRF headers correctly. A static GitHub Pages upload with no proxy cannot run this admin API. No frontend host or DNS changes are included in this ZIP.

## 4. Connect GoDaddy, Google Search Console and GA4

After confirming the hosting project preview works, add the custom domain in the frontend host, then enter only the exact DNS records it supplies in the GoDaddy account that owns maheshcommunications.in. Preserve unrelated records (email MX and TXT records). Wait for HTTPS to work and verify the canonical domain.

SEO configured: canonical URL, social metadata, LocalBusiness structured data, `sitemap.xml`, `robots.txt`, existing local service sections, image text, FAQ. Submit https://maheshcommunications.in/sitemap.xml only after the live domain is accessible, verify Google Search Console through its generated DNS TXT record, and request indexing. Sitemap lists the public homepage only; admin is not indexed. Verify the business details (name, address, contact number, service list) before publishing. Local SEO does not guarantee ranking.

The original privacy-minimized GA4 integration code remains, but collection is not activated in the new backend. After publishing, review the actual GA4 property and privacy/consent requirements, then connect the verified measurement ID and test the real events. Do not send names, phone numbers, IDs or payment details to analytics. No Search Console verification token or GA4 secret is included here.

## 5. Testing and launch

`npm ci` then `npm test` runs the updated persistent PostgreSQL/Edge adapter tests. These include admin/staff login roles, all service categories, enquiry submission, tracking, unread notifications, mark read/persistence, private PDF access and denial for staff/unauthenticated users. `npm run test:legacy` runs the older preview-only historical tests; some tests in the original ZIP were already stale (for example old service counts, old mobile number and DOM fixtures). Do not deploy the old SQLite preview or use demo payments for real transactions.

No live customer submissions were used for testing. Confirm the actual deployed browser login, notifications and PDF on desktop/mobile before public launch. Existing production payments remain unchanged/disabled in the submitted customer-mode backend; no new payment integration was added.

Original documentation is retained under `docs/` for historical context; earlier Render/SQLite instructions there are superseded by this README.

### Image compatibility update

All eleven original photos are included as both original WebP and losslessly converted PNG versions. The website now references PNGs using relative paths so the images resolve even when the extracted folder is opened locally. The original design, artwork, proportions and image pixels are unchanged. The downloaded ZIP contains project files at its root; extract it and upload those contents as a whole. Opening index.html directly can preview the layout, but working enquiries and admin login require an HTTPS frontend configured with the Supabase API proxy.
