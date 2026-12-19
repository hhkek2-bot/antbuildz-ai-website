# Antbuildz AI — CTO website improvement report

**Prepared:** 31 October 2026, Singapore time  
**Website assessed:** https://antbuildz.ai and https://www.antbuildz.ai  
**Audience:** Engineering, infrastructure, product, marketing and content teams  
**Purpose:** Prioritised improvement backlog based on a non-destructive external inspection.  
**Revision:** Includes live desktop/mobile browser verification at approximately 15:06–15:12 Singapore time. This supersedes the earlier browser-access limitation and pricing speculation.

## Executive assessment

The most urgent issue is availability: the `www` address returned an HTTP 525 error during repeated checks, although the apex address loaded. Several commercial pages return metadata but almost no meaningful content or links in their initial HTML. Eight article destinations in the Help Centre's initial HTML returned 404; a visible Help link was also clicked and reached the site's not-found page. The homepage's security headers differ from other sampled routes. Mobile and desktop Sign in links lead to different authentication experiences.

The site has a credible industrial visual identity and useful product explanations. At the tested widths, the main pages rendered, the pricing toggle worked, and Help search and accordions worked. The live pricing page shows one visible Agent/Sales/Rental+ offer. An earlier concern about duplicate visible pricing was not substantiated: the old Basic/Premium/Pro table remains hidden in the DOM. Old performance statistics found in search extracts were not present in the current rendered AI Agent text and are not reported as current claims.

There are useful foundations: all 62 sitemap entries returned HTTP 200 at the time of the check; the checked sitemap pages had unique titles and descriptions; robots.txt, sitemap.xml and llms.txt were available; and the Help Centre includes substantial crawlable text. These checks do not establish that pages are indexed, accessible, secure, visually correct or commercially accurate.

**CTO priority:** restore `www`; repair broken links; align desktop/mobile sign-in; make important page content reliably available in initial HTML; then improve trust, trial onboarding, security consistency and measurement. Preserve the existing design rather than start a redesign.

**Priority definitions:** P0 = urgent public entry-point failure; P1 = next sprint because it affects discovery, consistency or trust; P2 = planned improvement or verification. These are delivery priorities, not CVSS vulnerability ratings. No exploitable security vulnerability was established.

## Scope and evidence limits

- Inspection performed around 00:46–00:48 on 31 October 2026 Singapore time (30 October 16:46–16:48 UTC). Responses can change. Checks were from one network location; this does not establish global impact or duration.
- Used ordinary HTTP requests, inspected response headers and initial HTML, checked all sitemap URLs and additional unique internal links found in that HTML, and reviewed search-engine extracts. No intrusive exploitation, account access, purchase, form submission, configuration change or deployment was performed.
- Live browser access subsequently worked. Screenshots and interaction checks were performed at 1440 × 900 desktop and 390 × 844 mobile. Earlier tool-access problems are not evidence of a website security block. The browser viewport was restored after testing. Search extracts were treated as potentially stale and compared with rendered pages.
- The link crawl did not execute JavaScript, inspect every external link, validate all fragments, or see links introduced after hydration. It is not an exhaustive broken-link audit. An HTTP 200 is not proof of a correct page.
- No access to Google Search Console, Analytics, production logs, backend, identity configuration, hosting account or user data. No field Core Web Vitals, rankings, conversion rate, revenue impact, compliance certification or penetration-test result is claimed.
- The local project was used only for limited context and possible source pointers; its files were not established as identical to the live deployment. Implementation owners must identify the actual deployed revision before changes.

## Follow-up checks — 31 October 2026, approximately 09:15 Singapore time

The `www` homepage still returned 525, HTTP `www` still returned 404, and the apex homepage and pricing URL returned 200 from this location. Two of the previously reported Help links were independently rechecked and still returned 404. The homepage still lacked the sampled security headers. The original 62-URL sitemap and eight-link results remain a point-in-time audit, not a continuous monitor.

A second pass collected 44 distinct same-host image, stylesheet, script and social-image URLs from the **initial HTML of the 62 sitemap pages**. Each returned 200 to a HEAD request. No `<img>` in that initial HTML lacked an `alt` attribute; this does not assess whether the alternatives are meaningful or decorative images are correctly marked. Client-rendered assets, video sources, image `srcset` candidates, visual appearance and third-party assets were not comprehensively tested.

An attempt to obtain a mobile PageSpeed Insights result was denied with an API quota error, so there is no valid Lighthouse score or field performance reading in this report. The later browser pass covered the public journeys below. Booking submission, account creation and authenticated functionality remain untested.

## Live browser coverage and results

| Journey or check | Verified result | Evidence |
|---|---|---|
| Home, desktop and mobile | Readable hero, one rendered H1; no page-wide horizontal overflow at sampled widths; no broken loaded images in desktop DOM sample | [Desktop](02-home-desktop.png), [mobile](10-home-mobile.png) |
| Desktop Products menu | Opens; native keyboard Return opens and Escape closes; focus stays on trigger | [Menu](03-products-menu.png) |
| Pricing and annual toggle | Monthly US$49 / US$149 / US$299; annual equivalent US$39 / US$119 / US$239 per month, billed US$468 / US$1,428 / US$2,868 annually | [Monthly](04-pricing-desktop.png), [annual](05-pricing-annual.png) |
| Pricing mobile | No page-wide horizontal overflow at 390px; current comparison table is 700px wide inside a contained region; credit-pack table has populated rows | [Mobile](13-pricing-mobile.png) |
| Agent annual trial CTA | Opens Console Sign in; selected plan and yearly period persist into subsequent Sign up URL | [Sign in](06-trial-sign-in.png), [Sign up](07-trial-sign-up.png) |
| Demo form, desktop/mobile | Full name and work email controls visible; form stacks on mobile; legal references are plain text | [Desktop](08-demo-desktop.png), [mobile](09-demo-mobile.png) |
| Mobile Sign in | Opens public-site `/sign-in`, unlike desktop Console login | [Menu](11-mobile-menu.png), [destination](12-mobile-sign-in.png) |
| Agent widget | Opens on mobile; requires Google sign-in or email before a conversation | [Identity gate](14-chat-mobile.png) |
| AI Agent product page | Loads at both widths; current claims inspected; FAQ expands; no broken loaded images in sampled desktop DOM | [Desktop](15-ai-agent-desktop.png), [mobile](16-ai-agent-mobile.png) |
| Help search and FAQ | Search filters answers; expanded sales answer loads and links to Sales Specialist | [Answer](17-help-answer-mobile.png) |
| Help article navigation | Visible chatbot-comparison guide link reaches not-found page | [Broken destination](18-broken-help-article.png) |
| Keyboard focus | Visible outline observed on homepage logo; menu keyboard checks passed | [Focus](20-keyboard-products-desktop.png) |

These are sampled checks, not a complete cross-browser, accessibility or functional certification. Screenshots show the state captured, including animated content at that instant. Browser console sampling on Pricing returned no warning/error entries; it does not establish the absence of all runtime errors. No arbitrary overall score is assigned because field performance, conversion and backend security data are unavailable.

### P1 — Review the public development hostname and search exposure

**Evidence:** `https://develop.antbuildz.ai/` returned 200 to a browser-user-agent HTTP request and was surfaced as a separate search result. Its homepage HTML specified `robots: index, follow`, its canonical and Open Graph URL pointed to the development hostname itself, and no `X-Robots-Tag` was present in the sampled response. Its robots.txt includes `Allow: /` for the wildcard user agent, alongside explicit rules for particular bots. An alternate HTTP client received a different response; geographic and user-agent differences have not been mapped.

**Impact and uncertainty:** If this hostname is intended to be private or temporary, it may expose unfinished content and confuse visitors or search engines with another version of the website. The hostname alone does not prove a security incident, a leak, or that anyone accessed private data. Confirm its ownership and purpose before changing access. [Search result](https://develop.antbuildz.ai/)

**Owner:** Infrastructure + security + SEO.  
**Action:** Inventory this hostname and its environments; determine whether it is intentionally public, whether any sensitive data or test services are exposed, and whether current releases are separated from production. For private staging, restrict access using the organisation's approved authentication/edge controls. Coordinate search removal with the SEO team: `noindex` can be used when a page is publicly crawlable and Google can see it; access protection may be appropriate for sensitive content. Robots.txt alone is not an access-control mechanism and can prevent crawlers from seeing a `noindex` rule. Review indexed results and canonical strategy after the ownership decision. [Google noindex guidance](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

**Acceptance:** Every non-production hostname has an explicit owner, intended audience, data classification and approved access/indexing policy. Confirm the public response and Google Search Console status after changes; do not assume a canonical tag alone makes development content private.

### Benchmark: practical patterns from established SaaS websites

This is a limited comparison of public materials, not a complete competitive audit or a claim that Antbuildz lacks any specific feature. Intercom provides a [demo hub](https://www.intercom.com/view-demos) with task-specific videos, an interactive example and contact options; it also publishes a [detailed agent FAQ](https://www.intercom.com/help/en/articles/7837535-fin-ai-agent-faqs) with setup and product limitations and a [named customer case study](https://www.intercom.com/customers/hospitable). These suggest useful goals for Antbuildz:

1. Show a credible, clearly labelled industrial example from buyer question through supported recommendation and human handover; offer a direct demo path. Test it before describing it as live.
2. Publish clear setup, data-source, security, support, plan and limitation answers that reflect the actual product and are kept current.
3. Develop customer-approved case studies with a clear starting problem, deployment context, methodology, time period and evidence. Do not borrow competitors' performance figures or invent Antbuildz results.
4. Make trust easy to evaluate with accurate ownership, privacy, data handling and support information appropriate to current capabilities. Obtain legal and security review for claims.

Antbuildz already has product demos, Help answers and clear industrial examples. The useful benchmark is the complete buyer journey: fast understanding, believable evidence, easy evaluation, consistent next steps and reliable operations. The following specific gaps were observed: the public entry-point failure, broken Help article, sign-in inconsistency, trial-to-login friction, and missing legal links at demo consent. Named customer outcomes, actual conversion rates and enterprise assurance evidence need business verification before any claim that they are missing or inadequate.

## Prioritised engineering backlog

### P0 — Repair the `www` website entry point

**Evidence.** `https://www.antbuildz.ai/` and `/pricing` returned HTTP 525; `http://www.antbuildz.ai/` returned HTTP 404. Meanwhile `https://antbuildz.ai/` returned 200 and `http://antbuildz.ai/` redirected to HTTPS. The user-supplied `www` address is therefore broken from the audit location. Cloudflare describes 525 as a failed TLS handshake between its edge and the origin; the exact root cause is not yet known. [Cloudflare troubleshooting](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-525/)

**Owner:** Infrastructure / DNS / hosting.  
**Action:** Check the `www` DNS record, Cloudflare proxy and hostname routing, origin hostname/certificate/SNI and hosting custom-domain configuration. Configure a secure permanent redirect from both `http://www.antbuildz.ai` and `https://www.antbuildz.ai` to the matching path and query on `https://antbuildz.ai`. Preserve strict origin validation; do not weaken TLS merely to suppress the error. Check campaigns, backlinks and external profiles for the `www` address.

**Acceptance:** From multiple independent networks, both `www` protocols redirect in one hop to the canonical HTTPS hostname, including `/pricing` and a URL with a query string; the final page returns 200 with a valid certificate. Add external uptime checks for all four hostname/protocol variants and alert on 4xx/5xx, failed TLS and redirect regressions.

### P1 — Repair eight Help Centre links returning 404

**Evidence:** The server-rendered [AI Help Centre](https://antbuildz.ai/help/ai) links to the following destinations, each of which returned 404 in this audit:

1. `/resources/why-ai-agents-work-with-an-integrated-webstore`
2. `/resources/ai-agents-vs-chatbots-for-industrial-b2b`
3. `/resources/ai-agent-vs-chatgpt`
4. `/resources/why-industry-specific-ai-agents-matter`
5. `/resources/what-is-an-ai-sales-agent`
6. `/resources/how-ai-agents-learn-from-business-knowledge`
7. `/resources/how-to-test-ai-agent-responses`
8. `/resources/how-ai-agents-improve-over-time`

**Owner:** Web engineering + content.  
**Action:** Identify the intended live articles and correct the Help links. For previously published or indexed URLs, restore the intended content or permanently redirect each old URL to its genuinely equivalent replacement; do not redirect unrelated articles to the homepage. A search extract still surfaced the test-responses URL, showing that a currently failing address can remain discoverable. [Example search result](https://antbuildz.ai/resources/how-to-test-ai-agent-responses)

**Browser reproduction:** Open `/help/ai`, expand “How is Antbuildz AI Agent different from a traditional chatbot?”, then select “Read the guide: How AI Agents Differ from Chatbots”. The destination displays “This page is no longer available”. [Screenshot](18-broken-help-article.png). The rendered “What is an AI Sales Agent?” answer now links to `/ai-roles/sales-specialist`, while its legacy resource link remains in the hidden fallback DOM. Therefore, the eight-link count applies to initial HTML; do not assume every one of those links is still visible after hydration.

**Acceptance:** Each Help link loads the intended article; legacy URLs have appropriate permanent redirects when applicable; confirm links from the rendered page, sitemap, search results and external references. Add a scheduled link checker that covers rendered internal links and checks anchors and key external destinations. Review Search Console 404s and inbound links before deciding the mapping. The local source has possible pointers in `lib/help-faq-content.ts` and `lib/resource-seo.ts`; verify against deployed source first.

### P1 — Deliver meaningful content in initial HTML on commercial pages

**Evidence:** With a normal HTTP GET, `/pricing`, `/ai-agent`, `/ai-webstore-suite`, `/ai-agent-console`, `/book-a-demo`, `/resources`, `/about`, and eight `/who-we-serve/...` industry pages delivered a title and metadata but no initial HTML H1 or anchor links, and only 6–11 visible text words in each response, essentially the document title. `/pricing` did not contain the string `US$49` in the response. The homepage returned meaningful initial text and one H1; `/help/ai` returned substantial content and links. The same pricing result occurred with Mozilla, Googlebot and OAI-SearchBot user-agent strings.

**Why it matters:** Pages dependent on client-side execution can be rendered by Google, but rendering is a separate stage and other crawlers or assistive agents may not execute JavaScript. A script, network or hydration failure can also leave visitors without content. This finding does **not** prove Google cannot index the pages or that the rendered H1 is absent. [Google JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)

**Owner:** Web engineering + SEO.  
**Action:** Server-render or pre-render the actual public page content: one descriptive H1, substantive copy, primary navigation, plain `<a href>` internal links, primary CTA and current approved plan details where relevant. Preserve interactive enhancement and existing design. Avoid a separate bot-only version; keep rendered and initial content consistent. Ensure structured data reflects visible current content.

**Acceptance:** With JavaScript disabled, the listed pages expose their main headings, meaningful content, navigation and links; pricing displays approved plans and terms. With JavaScript enabled, compare content and complete navigation at mobile and desktop sizes. Test Google Search Console URL Inspection rendered output after deployment. Monitor JS errors and failed hydration in production.

### P1 — Align mobile and desktop authentication entry points

**Evidence and reproduction:** On desktop, the header Sign in link points to `https://aiconsole.antbuildz.com/app/login`. At 390px, open the mobile menu and select Sign in: it opens `https://antbuildz.ai/sign-in`. The latter renders a different form with Google and LinkedIn buttons; the Console login shows Google and email/password. [Mobile destination](12-mobile-sign-in.png), [Console destination](06-trial-sign-in.png).

**Impact:** Returning users can encounter different identity providers and account expectations depending on device. This is a confirmed route inconsistency, not proof that either authentication backend is broken.

**Owner:** Frontend + identity/product owner.  
**Action:** Decide the intended login and registration service for this product and use a shared route configuration for desktop, mobile, pricing and footer links. If both experiences are intentionally supported, explain the difference and provide reliable routing. Check the mobile Create account link to `/signup` as part of the same change.

**Acceptance:** The same user intent reaches the same supported account flow on desktop and mobile; chosen plan, billing period and safe return destination survive. Use a designated test account to verify login, reset-password, signup and return navigation. Do not remove an identity provider without validating existing users.

### P2 — Remove retired pricing content and align search representations

**Evidence:** The current rendered pricing cards are Agent, Sales and Rental+, and the annual toggle works. DOM inspection found three tables: current credit packs, a hidden 25-row Basic/Premium/Pro comparison table with zero rendered width, and the current 31-row comparison table. Search extracts had included the older plans. The hidden legacy table is confirmed; whether it caused the stale search extract is an inference, not established causation.

**Owner:** Web engineering + SEO + commercial owner.  
**Action:** Remove retired fallback content from the deployed output, and generate current initial HTML, hydrated content and metadata from the same approved commercial source. Check checkout prices separately. Request recrawling and inspect Google's rendered page after deployment. Do not change the current approved pricing merely to match an old extract.

**Acceptance:** One current plan model across initial HTML, rendered DOM, accessibility tree, metadata and checkout; no retired Basic/Premium/Pro table in the current public pricing document. The monthly/annual arithmetic and trial terms are verified by the commercial owner.

**Claims clarification:** Older figures such as 3× leads, 50% faster quotes and 65% AI decisions were not present in the inspected current AI Agent body text, so they are not current defects. Current integration statements and the FAQ claim about tenant isolation and encryption should be supported by the product/security owners. The external review did not verify those backend capabilities.

### P1 — Standardise browser security protections across public routes

**Evidence:** GET responses for `/pricing` and `/help/ai` included `Strict-Transport-Security: max-age=31536000`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`. The homepage GET response did not include these headers. The three sampled page responses did not expose a `Content-Security-Policy` or `X-Frame-Options`. This is an observed defence-in-depth gap, **not proof of an exploitable vulnerability**; other application or edge protections may exist.

**Owner:** Security / platform engineering.  
**Action:** Investigate why policies differ by route and align the edge/app configuration. Roll out an appropriate CSP in report-only mode first, inventorying scripts, frames, images, fonts and the agent widget. Add a tested framing policy using CSP `frame-ancestors` (and `X-Frame-Options` where compatible), `nosniff`, a suitable referrer policy and HSTS after confirming the HTTPS posture of affected hosts. Do not add `includeSubDomains` or preload until every relevant subdomain is verified. Review permission policies and cross-origin behaviour against actual requirements. [OWASP secure headers](https://secure-headers-project.owasp.org/best-practices/)

**Acceptance:** Check headers on GET responses for `/`, `/pricing`, `/help/ai`, errors and redirects. CSP enforcement does not break product functionality; framing restrictions match approved embedding use cases; security-header regression checks run in CI or deployment monitoring.

### P2 — Make trial onboarding match the CTA

**Evidence and reproduction:** On Pricing, select Annual and the Agent “Start 14-Day Free Trial” CTA. The destination is Console Sign in. A secondary Sign up link opens an email-verification registration screen. The selected plan and annual period survive in the URL, which is positive, but a visible plan/trial summary was not shown on the captured screens. Signup copy says “Console accounts are Antbuildz users. Storefront customer logins cannot create a workspace here.” [Sign in](06-trial-sign-in.png), [Sign up](07-trial-sign-up.png).

**Impact:** A new prospect is asked to sign in before creating an account, and receives internal account-model terminology at a sensitive conversion step. This is conversion friction; abandonment has not been measured.

**Owner:** Product + frontend + identity.  
**Action:** Route first-time trial intent to a clear signup or “Create account / Already have an account” choice. Show selected plan, billing period and approved trial/payment terms throughout. Replace internal workspace/storefront terminology with a short explanation meaningful to the intended buyer; retain a help link for account confusion.

**Acceptance:** A new visitor can identify the next step immediately, sees what trial they selected and retains that context on return. Verify the entire registration and trial-provisioning path with a designated test account; compare completion events before/after. No claim is made here about whether a payment card is required.

### P2 — Link the legal documents at demo consent

**Evidence and reproduction:** `/book-a-demo` states that continuing shares details with Calendly and refers to Terms of Service and Privacy Policy. The terms and privacy references are plain text, not links. DOM link inspection found only homepage links on the captured demo page. [Desktop form](08-demo-desktop.png).

**Owner:** Frontend + product/legal content owner.  
**Action:** Add accessible links to the exact applicable terms and privacy documents beside the notice; ensure users can read them without losing form progress. Confirm that the notice accurately describes the actual booking/data flow. This is a trust/usability finding, not a legal compliance determination.

**Acceptance:** Both documents are reachable using keyboard and touch, resolve successfully and apply to the product/booking service. The booking button remains reachable on small screens with the agent widget present.

### P2 — Clarify illustrative demos and offer a low-friction evaluation path

**Evidence:** The AI Agent hero contains an animated conversation with “Online” and “Type your question...” but no actual input control. No visible illustrative/demo label was found in that page's body text. The separate mobile Emma launcher opens an identity gate requiring Google or email. The homepage does have an accessible description calling its example illustrative; that does not resolve the separate product-page ambiguity. [Product hero](15-ai-agent-desktop.png), [widget gate](14-chat-mobile.png).

**Owner:** Product design + growth + frontend.  
**Action:** Label scripted examples “Illustrative conversation” and avoid fake input affordances that imply a usable live chat. Make the real demo action clear. Consider a bounded anonymous example using public, curated data, or a short guided walkthrough before asking for identity. Retain abuse controls; this recommendation is not to expose private customer knowledge or remove authentication from the actual product.

**Acceptance:** In a short usability test, new visitors can distinguish the example from a real chat and start the intended evaluation without guessing. Any public demo has safe data, rate limits, a fallback and truthful capability descriptions. Measure demo engagement and qualified enquiry conversion.

### P1 verification task — Complete the booking and trial journey

**Status:** Public entry steps were tested; booking submission, verification emails, account provisioning, payment and sales receipt were not exercised.

**Owner:** QA + sales operations + identity/product owner.  
**Action:** Use an explicitly designated internal test booking or test environment to complete homepage → product/pricing → demo → confirmation, plus trial signup → verification → correct workspace/plan. Test validation, duplicate submissions, slow/error states, keyboard/touch and return navigation. Confirm both visitor acknowledgement and receipt by the intended sales destination. Verify attribution across the `.ai` website, `.com` Console and booking provider.

**Acceptance:** A real authorised test record arrives at the correct destination exactly once, confirmation is accurate, trial entitlements match the chosen offer, and cross-domain events can be reconciled with records. This is required verification, not an assertion that delivery currently fails.

### P2 — Improve AI discoverability and search usefulness

**Evidence:** `/robots.txt` returns `Allow: /` for all user agents and advertises the sitemap; `/llms.txt` is available and explains the product model. Eight industry links in llms.txt use older root-level paths which return 308 redirects to `/who-we-serve/...` (checked on a representative path); update them to final canonical URLs for clarity. The Help Centre has direct Q&A, which is a useful starting point. Search and training crawler choices should be considered separately: OpenAI documents OAI-SearchBot and GPTBot as independently controlled. [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots)

**Owner:** SEO/content + engineering.  
**Action:** Fix the initial HTML and broken links first. Strengthen selected high-intent pages with clear definitions, fit and limitations, current product details, real workflow examples, authorship/review and verifiable evidence. Link guides to relevant product and industry pages. Update llms.txt from the same approved route and content catalogue, but treat it as an optional maintained resource, not a ranking mechanism. Maintain truthful structured data consistent with visible content; Google says special AI schema or AI text files are not required for its AI features. [Google AI features guidance](https://developers.google.com/search/docs/appearance/ai-features)

**Acceptance:** Every prioritised answer page has a useful question-led heading, a concise accurate answer, supporting detail, an appropriate next link and a named content owner/review date where meaningful. Test a fixed set of buyer questions monthly across Google and representative AI search products, record query/date/country, brand mention and cited URL; do not present prompt results as a statistically representative ranking.

**Suggested answer backlog:** Consolidate these answers into existing product, pricing and Help pages before creating more routes. Each answer needs a brief direct response, practical detail, limitations and a relevant next step.

| Buyer question | Best existing content home | Evidence required |
|---|---|---|
| What does Antbuildz AI do for an equipment supplier? | Home / AI Agent | Accurate workflow and intended buyer |
| How is it different from a scripted chatbot or general AI tool? | Help / comparison guide | Specific demonstrated controls and limitations |
| Can it check stock or rental availability? | AI Agent / Help | Supported connections, update frequency and failure behaviour |
| Can I use it without an Antbuildz webstore? | AI Agent / Pricing | Approved plan requirements |
| What data can I upload, and who can access it? | Help / trust information | Verified file support, access, retention and deletion policy |
| What counts as a conversation credit? | Pricing / Help | Billing definitions and clear worked examples |
| What happens when the AI is unsure? | AI Agent / Help | Tested clarification and human handover behaviour |
| How do I start, and what happens after the trial? | Pricing / getting-started material | Approved setup, trial and billing terms |

For structured data, validate actual JSON-LD against current visible content and supported schema types. Do not invent reviews, ratings, offers or certification. Keep company identity, product names and canonical URLs consistent across pages and external company profiles. No change can guarantee inclusion in an AI answer.

### P2 — Establish measurement and page-speed baselines

**Evidence:** No production field performance, analytics or Search Console data was available. Server response timings from a single request are not Core Web Vitals.

**Owner:** Web engineering + growth.  
**Action:** Verify Search Console and sitemap submission; inspect page indexing, crawl errors, query performance and the rendered version for priority pages. Establish privacy-respecting GA4 or equivalent event measurement for product-to-pricing, demo start, demo confirmation and agent engagement. Validate events using test traffic and compare booking records. Measure real-user Core Web Vitals by device and route, and use repeatable Lighthouse mobile and desktop lab runs to diagnose issues. Measure actual image/video/script transfer before choosing optimisations.

**Acceptance:** An agreed dashboard shows traffic source → pricing/demo → confirmed booking, with event definitions and owners. For Core Web Vitals, use the 75th percentile targets of LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1, segmented by mobile and desktop where sufficient data exists. Report missing data rather than estimating. [Web Vitals guidance](https://web.dev/articles/vitals)

### P2 — Complete desktop/mobile UX and accessibility review

**Evidence:** Desktop/mobile screenshots and sampled interaction checks are included above. The tested home and pricing layouts had no page-wide horizontal overflow; mobile Help also measured 390px content width in a 390px viewport. A visible logo focus outline and keyboard menu opening/closing were observed. This does not establish full accessibility conformance.

**Owner:** Design + QA + frontend.  
**Action:** Extend QA to 320px mobile, tablet, large desktop and 200–400% zoom, Safari/iOS, Chrome/Android and Firefox. Check keyboard-only navigation, menu focus order, accessible names, screen-reader announcements, contrast and reduced motion. Ensure mobile comparison tables have an obvious scroll affordance and can be operated without dragging. Review the AI Agent mobile hero's justified paragraph spacing and align body copy left for more even reading. Check the floating widget against text, sticky CTAs, keyboards and form errors. Consider a contextual hero CTA on Home; the header already provides Book a Demo, so this is an experiment rather than a missing-navigation bug.

**Acceptance:** Document screenshots and reproducible issues by viewport; resolve blockers for the main booking journey; run automated accessibility checks plus manual keyboard and screen reader testing. Do not label the site WCAG-conformant without a full conformance assessment.

### P2 — Run an authorised application security review

**Evidence:** This review covers only public responses and selected headers. No authentication, authorisation, session, API, cloud, dependency or data-isolation testing was performed.

**Owner:** Security lead + application owner.  
**Action:** Agree a written scope and safe test window for staging and production, including the website, sign-in, AI Agent, knowledge uploads, backend APIs and third-party integrations. Verify tenant isolation, server-side authorisation, input/output handling, upload restrictions, rate limiting, session/cookie protections, dependency and secret scanning, logging, backups and incident response. Evaluate AI-specific risks such as untrusted instructions and inappropriate exposure of tenant knowledge, with realistic test data. Bring in an independent penetration test for a launch or enterprise procurement where proportionate.

**Acceptance:** A documented, owned risk register with reproducible findings, severity, remediation deadlines and independent retesting. Do not interpret missing header findings or this report as a security certification.

## Delivery sequence and ownership

| When | Work | Lead | Definition of done |
|---|---|---|---|
| Immediately | Repair `www` and add availability monitors | Infrastructure | All hostname/protocol variants redirect or load correctly across multiple networks |
| Next 1–3 working days | Repair Help links; align mobile/desktop login; link demo legal documents; inventory development hostname | Web + content + platform | Correct destinations in live browser; environment owner and intended access documented |
| Next 1–2 weeks | Server-render priority pages; remove retired fallback content; standardise headers; verify booking/trial completion | Web + security + QA | Initial HTML matches rendered content, policies pass, authorised test records arrive |
| Next 2–4 weeks | Improve trial/demo clarity; extend accessibility tests; establish performance/analytics baseline and scoped security review | Product + growth + QA + security | Measured funnel, reproducible tests and owned remediation backlog |
| Ongoing | Content review, technical monitoring and search/AI visibility checks | Content + growth + engineering | Monthly review with accountable owners and observable trends |

Timing is a suggested target, subject to team capacity and incident severity; it is not a promise of completion.

## Team handoff and release gates

Create a ticket per finding with its priority, accountable owner, exact affected URL, reproduction steps, screenshot where applicable, proposed change and acceptance checks from this report. Start by identifying the production commit/build; the local workspace is not proven to be that deployment. Keep environmental changes and code changes separately reviewable.

For the next release, require: successful hostname/TLS and redirect checks; zero broken internal links in the priority journeys; current main content in initial HTML; desktop/mobile CTA destination parity; one approved pricing source; keyboard-usable navigation and forms; a completed authorised booking/trial test; and no regression in agreed security headers. Add monitoring to catch recurrence rather than relying on another manual audit.

Security and operational sign-off still requires evidence from the owners of authentication, APIs, tenant data, secrets, dependencies, backups and incident response. Marketing sign-off requires approved pricing and capability claims. Analytics sign-off requires verified events, not merely a tracking script being present.

## Verification commands for engineering

```sh
# Run from independent networks; inspect both status and redirect Location.
curl -I https://www.antbuildz.ai/
curl -I https://www.antbuildz.ai/pricing
curl -I http://www.antbuildz.ai/
curl -I https://antbuildz.ai/

# Compare policy headers on actual GET responses.
curl -sS -D - -o /dev/null https://antbuildz.ai/
curl -sS -D - -o /dev/null https://antbuildz.ai/pricing

# Inspect initial HTML; then compare with a fully rendered browser and Search Console.
curl -sS https://antbuildz.ai/pricing
curl -I https://antbuildz.ai/resources/how-to-test-ai-agent-responses
```

Avoid publishing access tokens, customer information, cookies or full sensitive logs in issue trackers. Use monitoring and deployment workflows already approved by the team.
