# Antbuildz AI Blog & Resources Standard (`antbuildz.ai/resources`)

> **Gold Standard Reference Article:** `https://antbuildz.ai/resources/what-is-an-ai-sales-agent` (admin slug: `whatisanaisalesagentforcomplexproducts`, updated 28 November 2026).  
> Follow every rule below whenever publishing or updating Resource articles in `https://panel.antbuildz.com/admin/resources`.

---

## 1. Positioning & Commercial Voice

- **Product Name:** Lead with **`Customer AI Agent`** (`Customer AI Agent for Complex Products, Services & Engineering`).
- **Scope:** Antbuildz handles complex multi-step conversations not only for physical **complex products** (machinery, equipment, spare parts, instruments) but also for **engineering workflows and complex B2B services** (preventive maintenance contracts, breakdown servicing, commissioning, calibration/testing, fabrication, and technical site projects).
- **Product Hierarchy:**
  - **Customer AI Agent** = Core product for 24/7 inbound customer conversations across sales, rental, product guidance, customer service, technical support, and after-sales.
  - **AI Sales Agent / Sales Specialist** = The sales role of the Customer AI Agent (explain this bridge clearly when targeting `"AI Sales Agent"` keywords).
  - **AI Webstore Suite** = Optional product-discovery and structured catalogue/inventory layer that feeds the Customer AI Agent.
- **Target Audience:** Global English B2B & complex-product businesses (avoid restricting examples to Singapore/Malaysia unless writing a local case study). Use British English (`catalogue`, `enquiry`, `personalised`, `organisation`).
- **Core Commercial ROI Pillars (weave in naturally where relevant):**
  1. **Zero Lead Leakage:** Stopping after-hours, weekend, specification-confusion, and rigid-form leaks—where capturing even **one** serious enquiry pays for the subscription (**plans start from US$49/month**).
  2. **Speed-to-Lead Conversion:** Responding in **seconds 24/7** with technical spec clarity and qualifying questions wins B2B shortlists over slow manual replies or generic `"We'll reply in 24 hours"` auto-responders.
- **Commercial Safety & Anti-AI Copy Rules:**
  - Do not invent statistics, conversion percentages, client counts, or unverified features.
  - Avoid AI writing tells (`"it's not X, it's Y"`, `"no X, no Y, no Z"`, broetry, or trailing participle clauses).

---

## 2. SEO + AEO + GEO Structure

- **Title (`Title` field):** Clear, descriptive, global English, ~55–70 characters, includes `Customer AI Agent` where natural.
- **Meta & Visible Summary (`Description` field):** Strictly **145–160 characters** (2 crisp sentences covering what it is + business outcome). This populates `<meta name="description">`, social previews, and the visible sub-summary directly beneath the `H1`.
- **Direct Answer Card (Top of `Body`):** Start the article body with a **40–60 word standalone summary** inside a `<blockquote>`:
  ```html
  <blockquote><p><strong>Direct Answer:</strong> ...</p></blockquote>
  ```
- **Heading Hierarchy (`Body`):**
  - Never use `<h1>` or `<h4>` inside the article body.
  - Main sections = **`<h2>`** (phrase most main headings as natural buyer questions, plus `<h2>Frequently Asked Questions</h2>` and `<h2>Conclusion</h2>`).
  - Multi-paragraph sub-sections, `Step 1..5`, and every FAQ question = **`<h3>`**.
- **Comparison Tables:** Always use real HTML `<table>` elements for `"X vs Y"` comparisons (never replace tables with screenshots/images, as LLMs and Google extract HTML tables).
- **FAQs:** Include **6–10 practical Q&As** near the bottom using `<h3>` for each question and a concise 2–3 sentence `<p>` answer.
- **Internal Links:** Include **3–6 natural contextual links** in the body and conclusion to `/ai-agent`, `/ai-roles`, `/ai-webstore-suite`, `/who-we-serve`, `/pricing`, and `/book-a-demo`.

---

## 3. Medium-Style Formatting & CKEditor Rules

- **Medium Paragraph Rhythm:** Group choppy 1-sentence lines into clean **2–3 sentence `<p>` paragraphs** (~40–75 words each).
- **Real Lists Only:** Use `<ol><li>...</li></ol>` or `<ul><li>...</li></ul>`. Never write `1.`, `2.` as separate `<p>` paragraphs.
- **Prevent Inline Merging & Stretched Gaps:** The live `antbuildz.ai` renderer merges standalone `<p><strong>Short Title</strong></p>` lines onto the same line as the following `<p>`, while `<h3>` adds a `35.5px` top margin. Therefore:
  - **Tight 1-paragraph numbered items** (e.g., the 5 Roles): format as `<ol><li><strong>Title</strong><br>Description</li></ol>` (renders with compact `10px` spacing).
  - **Short bold labels** (e.g., `Objective`, `Example`): format as `<p><strong>Label</strong><br>Description</p>`.
  - **Multi-paragraph sub-sections, Steps, and FAQs**: use `<h3><strong>Title</strong></h3>`.
- **No Spacer Paragraphs:** Remove any empty `<p>&nbsp;</p>` or blank `<p></p>` elements.

---

## 4. Admin Panel & Frontend Sync Protocol (`panel.antbuildz.com/admin/resources`)

1. **Back up** existing `Aiweb` records before any batch edit (reference baseline backup: `output/panel-aiweb-resources-backup-2026-11-28.json`, full Gold Standard set: `output/panel-aiweb-resources-gold-all28-2026-11-30.json`).
2. **When Editing an Existing Article:**
   - Never modify `Slug`, `Websites` (`Aiweb`), `Category`, `Priority`, or `Cover` unless explicitly instructed.
   - Update `Title`, `Description`, `targetReader`, `keyPoints`, `cta`, and `Body` together so no stale `"AI sales agent"` strings remain in the database payload.
   - Always open the target row via its `ACTIONS` → `EDIT` button, verify `formComp.state.data.slug` matches the target slug before editing CKEditor (`setData`), sync `formComp.changeValue(...)`, click `SUBMIT`, wait for `Sent Succesfully`, and verify the live rendered URL on `https://antbuildz.ai/resources/<canonical-slug>`.
   - If changing an existing article's `Title` or `Description`, also check `lib/resource-copy.ts` (`RESOURCE_RELEASE_TITLES` / `RESOURCE_POSITIONING_OVERRIDES`) and `lib/resource-seo.ts` if static overrides are still active.
3. **When Creating a Brand-New Article (`Add New`):**
   - Set `Websites` = `["Aiweb"]` (mandatory so the article appears on `antbuildz.ai`).
   - Set `Slug` = concise lowercase hyphenated slug (e.g., `stop-b2b-lead-leakage-with-customer-ai-agent`).
   - Set `Category` = one of the 5 active `Aiweb` categories, `Active` = `active` (`1`), and `Priority`.
   - Ensure the `Cover` image (5:3 ratio) uses either a clean industrial/product visual without duplicate title text, or uses **"Customer AI Agent"** (never outdated `"AI Sales Agent"` text baked into the artwork).
   - Register the new slug/title/description in `lib/resource-seo.ts`, `app/sitemap.ts` (if static), and `public/llms.txt`.
4. **E-E-A-T Proof Requirement:** Include at least **1 concrete complex-product specification example** per commercial article (e.g., boom lift working height vs. horizontal outreach at 230 kg / 450 kg load, pump flow/head duty point, MRO hose pressure/temperature rating, or spare-part serial fitment).
