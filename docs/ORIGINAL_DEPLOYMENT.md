# Deployment and launch guide

## Current scope: public, free test demo
The owner selected free testing only. Do not point the live business domain at this preview or submit it for indexing. Render free web services may stop when idle and erase local SQLite files on restart or redeployment. Do not submit real customer data, documents, or payments. This package includes a public synthetic-only demo and an explicitly non-indexable response. Live document upload is NOT enabled.

### Local owner setup on Windows
Use Node.js 22.13+ and Python 3 for fictional uploads. In the project folder:
```powershell
python -m pip install -r requirements.txt
$env:ADMIN_USERNAME='owner'
$secret=Read-Host 'Choose your unique admin password (at least 14 characters)' -AsSecureString
$env:ADMIN_PASSWORD=[System.Net.NetworkCredential]::new('', $secret).Password
node server.js create-admin
Remove-Item Env:ADMIN_PASSWORD
$env:PAYMENT_MODE='demo'
node server.js
```
Access http://localhost:8080/admin with username **owner** and the password you chose. The account is stored in data/business.sqlite; keep that database private and back it up. Re-running the create-admin command changes the password and invalidates existing sessions. Do not commit the database to Git. No default password is supplied.

### Free Render preview (no paid disk)
1. Create a private GitHub repository with the extracted package contents; exclude data/, .env and all passwords. Push the files to it.
2. Sign in to https://dashboard.render.com and connect the repository as a Blueprint (render.yaml), or create a free Node web service with build command npm install --ignore-scripts and start command npm start.
3. Set NODE_ENV=production, DEPLOYMENT_STAGE=preview, PAYMENT_MODE=disabled, HOST=0.0.0.0, ADMIN_USERNAME=owner, and a private ADMIN_INITIAL_PASSWORD of at least 14 characters. No customer password is required. Use the service's HTTPS URL; the app uses RENDER_EXTERNAL_URL for allowed origin unless PUBLIC_ORIGIN is explicitly provided.
4. Wait for deployment and check /healthz, then open the service's generated HTTPS URL. The generated HTTPS root opens the public customer homepage without a password. Online submissions are disabled; customers can select a service and open a prefilled WhatsApp message. No form contact details, files or payments are collected. The /admin sign-in page is directly reachable; application-admin data requires an authenticated session. Admin authentication uses the provisioned account and its own private secret. An existing database user is never overwritten automatically. On an erased preview database the owner is initialized again from the configured secret. Do not remove the initial secret on ephemeral hosting while relying on this behavior.
5. Test admin login and tracking locally with synthetic records and ENABLE_SYNTHETIC_ENQUIRIES=yes; keep this variable unset or no on public hosting. The hosted preview does not accept file uploads or payments. The local demo supports fictional samples and demo payment.
6. Keep this preview on its generated onrender.com URL. Its robots.txt disallows crawling, sitemap is not served, and responses carry a noindex header. Do not link the business domain to the preview.

## Future production launch (not approved yet)
- Confirm hosting with a persistent private database or volume, HTTPS, backups and restore tests, operational access control and privacy/retention review. For a separately approved launch, use a persistent disk mounted at /var/data and set DATA_DIR=/var/data, NODE_ENV=production, PUBLIC_ORIGIN=https://maheshcommunications.in, HOST as required, PAYMENT_MODE=disabled, LIVE_ENQUIRIES_APPROVED=yes, and ACCOUNT_SETUP=two. Set distinct newly generated OWNER_PASSWORD and STAFF_PASSWORD of at least 32 characters in private environment variables. Remove DEPLOYMENT_STAGE=preview only after these launch requirements are satisfied. The server verifies the mounted disk and explicit approval before accepting real enquiries.
- Never migrate fictional demo records into production. Verify HTTPS cookies and the actual owner login; validate customer and staff UI in the deployed environment before promoting it.
- Verify the domain ownership and DNS management access. Add maheshcommunications.in as a custom domain on the selected production host; copy the exact DNS records it assigns. Preserve existing MX, TXT and unrelated records. Confirm root and www redirect to the chosen HTTPS canonical origin. Test the live homepage and admin before submitting for index.
- After successful live launch, verify a Domain property at https://search.google.com/search-console using the exact Google-generated DNS TXT record. Submit sitemap.xml under Sitemaps and request homepage indexing in URL Inspection. Indexing is not guaranteed. The package already includes the canonical, social metadata, business JSON-LD, sitemap and production robots.txt.

## Official document handling
The site currently collects enquiry contact details, requested service, document-prepared checkboxes, and optional delivery information. Government identity scans, student records, bank evidence, Aadhaar numbers, biometrics, OTPs and passwords are not collected. The application provides official/authorized submission links. Legal authorization and permission alone are not a substitute for a scoped document intake design.
Before real document intake is considered, obtain written authorization and confirm exact services, permitted records, legal basis, purpose, customer consent and notices, retention/deletion periods, access roles and logs, storage/backup location, encryption and key management, malware quarantine, deletion/revocation process and incident response. Obtain an independent legal and security review; do not label this package as compliant for official document uploads. Keep collection on authorized channels until that review is complete. Review all current public content and instructions before launch.

## Public demo update
The hosted preview now provisions only admin and staff1 from private hosting environment variables through the two-account startup mode. The direct /admin route is a sign-in page, not an unauthenticated dashboard. Keep the actual secrets private, and keep the public preview WhatsApp-only, with disabled payments, no-index controls and no-real-document policy. The tested login flow uses fictional accounts and records. This is not approval for public production.

### GA4 and Search Console (December 2026)
The dedicated GA4 account/property is Mahesh Communications / Mahesh Communications - Website (property 570849811, web stream 16572902383, Measurement ID G-73VMHL4BXX). The generate_lead key event exists in GA4. Optional account data sharing and enhanced measurement were disabled. Google Ads and other advertising integrations are not configured.
Analytics is disabled for the simple customer launch. For a separately reviewed future analytics integration, create a Measurement Protocol API secret in the web stream and store it in the hosting environment as GA4_API_SECRET. Set GA4_MEASUREMENT_ID=G-73VMHL4BXX, GA4_ENABLED=yes and PUBLIC_ORIGIN=https://maheshcommunications.in. Keep the API secret out of source and logs. Do not set GA4_ENABLED=yes or remove the preview gate on the free testing service. The code additionally refuses to activate analytics in preview/local or on any other PUBLIC_ORIGIN.
Optional consent is off by default and revocable via customer homepage controls. The server forwards only fixed page_view or generate_lead event names, a random client ID and numeric session ID, fixed canonical homepage metadata and denied ad consent. Analytics is not embedded in admin pages or customer documents, and no third-party script sees the enquiry form. A lead is emitted only after the first successful SQLite insert, not repeated requests. This is minimal server-side measurement, not full Google tag traffic attribution or clickstream reporting; actual GA4 event receipt, reports and event counting require production validation. The owner must verify the privacy notice and retention terms before activation.
The Search Console Domain property setup for maheshcommunications.in requires DNS TXT ownership verification. The registrar registration verification is pending; leave the existing public demo on its Render URL. After domain approval, review business-owner authorization, persistent hosting, SSL and DNS, confirm the canonical production site is publicly crawlable, then submit https://maheshcommunications.in/sitemap.xml and request indexing of the canonical homepage. The preview deliberately denies indexing and does not publish a sitemap.

### Dashboard navigation update
The admin drawer is closed initially, opens via the hamburger menu, and closes via its close button, backdrop, Escape, or selecting a section. Service categories are sourced from the requirements catalogue and filter enquiries by their stored service. The overview shows operational counts only, not revenue pages or summaries.

## Current tracking and two-account preview
The free preview remains non-indexable and accepts only synthetic service selections and document-preparation checks. Its customer homepage has no demo banner; the enquiry dialog retains the test-only warning. No identity scans or real customer details are collected; payment remains disabled.

A submitted enquiry returns a unique, cryptographically randomly generated 12-digit tracking ID. Customer tracking is blank on open and accepts only this ID; the status endpoint returns only the ID, status and timestamp. The submission receipt has a copy button. The private token is not displayed; it remains internal for safe retry and legacy development workflows.

Set ACCOUNT_SETUP=two with OWNER_PASSWORD and STAFF_PASSWORD in the Render dashboard (distinct, private, at least 14 characters). The only account names are admin and staff1. Staff can manage enquiries and update completion, while service settings, Google sync and other owner-only endpoints remain restricted. Existing legacy accounts and sessions are removed on startup in two-account mode. Old startup provisioning commands are ignored in that mode; use npm start on new services. Do not commit passwords. Free hosting can reset the database and tracking IDs. Replace preview credentials with unique strong passwords and approve persistent storage, privacy and retention before enabling real enquiries.

**Contact requirement:** Every service enquiry requires customer name and mobile number. Online submissions are disabled on free hosting. Contact fields are prepared for launch; customers can enquire through WhatsApp without submitting data to the website. Local automated tests use synthetic records only. Real contact details remain production-only after persistent hosting is approved.

## Persistent customer enquiry service (PostgreSQL)
The existing free preview stays unchanged until a separately provisioned PostgreSQL database is connected. The production customer mode uses a separate, PostgreSQL-backed service implementation rather than the ephemeral preview SQLite file. It serves the same customer and staff UI, accepts only simple service-enquiry fields, creates a 12-digit reference after the record is inserted, and stores enquiry details, tracking status, admin/staff password hashes and sessions in PostgreSQL. No payment, document upload, analytics or Google synchronization is enabled in this mode.

Launch requirements:
- A private, verified PostgreSQL database with durable storage, TLS, suitable capacity and a reviewed backup/retention policy. Use a free persistent Neon project if its current limits meet the centre's needs. Never use an expiring Render free database for real enquiries.
- In Render private environment configuration, set DEPLOYMENT_STAGE=customer, LIVE_ENQUIRIES_APPROVED=yes, PAYMENT_MODE=disabled, ACCOUNT_SETUP=two, DATABASE_URL (private TLS PostgreSQL connection string), OWNER_PASSWORD and STAFF_PASSWORD (two distinct generated secrets of at least 32 characters by default; set OWNER_SELECTED_PASSWORDS=yes only if the owner explicitly selects distinct passphrases of at least 16 characters), and use the existing HTTPS origin (PUBLIC_ORIGIN or RENDER_EXTERNAL_URL). Do not commit secrets.
- Use npm start, or the existing Render compatibility provisioning commands followed by npm start. The server refuses to start the customer stage if the database configuration or account setup is missing. The preview never silently switches to ephemeral customer record storage.
- After deployment, verify the authenticated admin and staff accounts, customer form, unique tracking ID, status update and persistent record storage. Use a controlled fictional record in a separate test database, or get explicit approval for a test enquiry; do not submit another person's information. Treat the site as a pilot until backups, privacy notice, retention policy and free-tier availability are confirmed.

Local verification: npm install --ignore-scripts && npm test. The PostgreSQL workflow test uses an embedded PostgreSQL engine, checks all nine services, admin authorization, contact fields, status changes, and closes/reopens the database to verify persistence. It does not depend on a hosted database connection.
