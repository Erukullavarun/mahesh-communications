# Mahesh Communications
English-only reference-based website and admin panel. Requires Node.js 22.13+ (built-in SQLite). No npm packages needed.

## Local test (Windows PowerShell)
Open this folder in Antigravity terminal:
```
$env:ADMIN_USERNAME='owner'
$env:ADMIN_PASSWORD=Read-Host 'Choose a password of at least 14 characters'
node server.js create-admin
Remove-Item Env:ADMIN_PASSWORD
$env:PAYMENT_MODE='demo'
node server.js
```
Open http://localhost:8080 and http://localhost:8080/admin. Use fictional details. Demo payments never collect money. Set a service price in admin or submit an enquiry and quote it in Manage; customer uses the reference and private tracking key to pay. Admin can then update delivery and see daily/monthly receipts. SQLite is the authoritative transactional store; Google Sheets/Docs are private asynchronous mirrors, not editable sources of truth.

## Google integration
Create Apps Script project in owner's account, paste google-apps-script/Code.gs, run setup and authorize. Set Script Property SYNC_SECRET to a random secret of at least 32 characters. Deploy web app executing as owner, accessible to server requests (every POST requires HMAC). Set GOOGLE_SYNC_URL to deployment URL and GOOGLE_SYNC_SECRET to same secret in server environment. Restart server. Use Google documents tab to retry sync. Verify private permissions and dummy records before launch. No Google account has been configured here.

## Payment integration
Set PAYMENT_MODE=test, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET in server environment. Configure payment.captured and refund.processed webhook at HTTPS public origin /api/webhook. Test actual gateway checkout and refund events before live mode. Refund initiation is through provider dashboard, not this app. No live merchant account configured. Do not reuse demo database for live operation.

## Deployment
Host Node server on persistent storage with HTTPS reverse proxy; set NODE_ENV=production, PUBLIC_ORIGIN=https://your-domain, HOST as appropriate, DATA_DIR to private persistent volume. Keep secrets out of GitHub. Static-only hosting cannot run this backend. Configure backups, privacy/retention, delivery eligibility, actual prices, anti-abuse and merchant approval before launch. Admin password reset is via create-admin command. No uploads of identity documents. Unslop repository https://github.com/jlwin/unslop_ai is a writing reference, not a UI library; not executed here.

## V3 – application-specific checklists
The customer selects a service and then an application type. The website shows an indicative checklist with an official source link; checkboxes report preparation, not actual verification. The application type and selected items are validated server-side, saved in SQLite, displayed in the admin Manage dialog with missing items and contact buttons, and included in the Sheets/Docs mirror. Bank account and KYC enquiries are guidance only; use bank-authorized channels. New Aadhaar enrolment is free at authorized centres. Do not describe shop assistance charges as official fees.

The only upload feature is a local demonstration of blank or fictional ID card artwork (PDF/JPG/PNG up to 2 MB), downloaded through an authenticated admin endpoint. It is NOT a live identity-document upload portal. File signature checks are not malware scanning. Before any production upload feature, the authorized adult business owner must confirm lawful purpose, authority and consent, implement a reviewed secure private storage and malware scanning/quarantine workflow, restricted access and retention/deletion. Do not collect government IDs, real student records, financial/KYC evidence, OTPs or passwords in this application. Sensitive paperwork goes directly to official or authorized channels. Do not use real personal data during testing.

Checklists are in requirements.js; review against current official service rules before launch, especially Andhra Pradesh rice card and transport workflows. For new Aadhaar or eligible instant e-PAN, direct customers to the free official service; verify any separate optional assistance charge before listing. Payment mode remains disabled by default. Razorpay has a no-setup-fee option, but platform fees and GST may apply. Do not advertise all gateway payments as free. A merchant UPI QR can be a separate low-cost option only if the owner verifies transaction settlement through the bank; automatic payment confirmation is not included for QR. Use separate databases for demo/test/live. Revenue summaries now filter by payment mode.

## V4 – application forms and sample compression
Install Python 3 and run `python -m pip install -r requirements.txt` before using local demo uploads. If Python has another executable name, set `PYTHON_COMMAND` to that executable. All service tiles open their selected service form, with separate application types and checklist rows. Each row has an optional fictional sample upload in local demo only. PDF, JPG/JPEG, PNG and WebP are supported: up to 10 MB each, five files and 30 MB total; each stored output is at most 1 MB (decimal units). Image files become JPEG with metadata removed. PDFs are repacked and embedded images may be downsampled; encrypted, signed, interactive and overly complex PDFs are rejected. If the limit cannot be reached, the request fails without saving any files or enquiry. Check readability of compressed samples. No originals are stored in SQLite. The admin review shows the checklist item, original size, stored size and authenticated download. No uploads are enabled outside local demo. Real Aadhaar, PAN, bank/KYC and student documents must go directly to authorized channels. This sample tool is not a production malware scanner or secure document intake solution. Earlier V3 2 MB artwork instructions are superseded by this section. Existing demo artwork records retain their old download path. Google mirrors contain checklist metadata, not uploaded file bytes. Never use actual personal records in demo.


## Local SEO update
The homepage now contains a localized title, description, social metadata, LocalBusiness JSON-LD, static service descriptions, nearby area references, FAQ and improved image metadata. The server serves robots.txt; admin remains noindex. Nearby area references invite enquiries and do not establish delivery coverage or branch locations. Confirm actual business address, hours, service availability and delivery area with the owner before publishing.

After the public HTTPS URL is confirmed, add an absolute canonical URL, og:url, og:image (public image URL), and absolute schema url/logo/image URLs. Create sitemap.xml listing only the canonical public homepage, add it to the server static assets and MIME map, and add its absolute URL to robots.txt. Submit it in Google Search Console and request indexing. Do not use localhost or a placeholder domain in production metadata. The existing README's deployment, privacy and payment requirements remain unchanged.

## Service-specific forms and document review
Clicking an individual service locks the form to that service. The general Apply Online button still permits service selection. Choose an application type to display only its requirements. In local demo, attach blank or fictional files directly to each document row; selecting a file also marks that row prepared. Confirm sample consent and submit. In Admin → Document review → View documents, review each required item, prepared status, attachment size and authenticated sample download. Real identity and banking documents remain excluded from uploads, and official submission links remain available. The existing backend, payment logic, storage limits and access control are unchanged.

## Deployment preparation (December 2026)
See DEPLOYMENT.md for local permanent-owner provisioning, the password-gated free Render preview and the separate production launch checklist. Canonical, Open Graph image/URL, LocalBusiness URLs and XML sitemap are set for the future production domain. The free preview stays non-indexable, accepts only fictional test enquiries, and must not use the live business domain. The SQLite database is ephemeral on a free preview; no real identity uploads are enabled. Run the automated functional tests with npm test after installing Python requirements.

The free public demo exposes the customer homepage without login and a separate admin sign-in page at /admin. Administrative data requires an authenticated session.

### Privacy-minimized GA4 (production-ready configuration only)
See DEPLOYMENT.md for the dedicated GA4 property, consent controls and production-only Measurement Protocol integration. The public customer page must be deployed and domain verified before enabling. The admin panel and preview do not send analytics. The configured lead event is generate_lead. The automated test verifies the allowlisted payload and disabled preview, not actual GA4 receipt.

### Public customer demo
The free hosted preview opens the customer homepage directly, without an account or password. The public sample form only accepts predefined service choices and fictional document-preparation selections. No real customer contact details, uploads, payments or analytics are accepted. The private admin login is unchanged. Preview data may reset. Run npm test to verify the workflow.

### Admin navigation and service enquiry categories
The hamburger icon opens a collapsible navigation drawer on desktop and mobile. The overview and Enquiries by category screen provide separate service tiles with counts; each service has an independent searchable enquiry list. The standalone revenue page and overview revenue summaries are removed from the admin UI; existing quotes, payments/order status data and delivery functions remain unchanged in the underlying workflow.

### Updated preview tracking
New enquiries show a 12-digit tracking ID with a copy button. The Track Order dialog starts empty and requires only that ID; customers see the current status and update time. The owner and staff can manage enquiries using their respective account roles. Free-preview records remain temporary and test-only. Set the two account passwords using private hosting environment variables as described in DEPLOYMENT.md.

All service enquiries require customer name and mobile number. For the free preview, use fictional test values (Test Customer 1 and 0000000001); the authenticated management portal shows both fields. Do not enter real customer details until the production launch.

The preview has two sign-in usernames: admin (owner) and staff1 (staff). Credentials are configured privately in Render, never in the repository.
