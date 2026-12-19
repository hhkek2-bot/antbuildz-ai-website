# Antbuildz.com Blog Publishing, Admin Panel Control & SEO/GEO/AEO Master Prompt

Copy and paste the complete prompt block below into your **Codex Scheduled Job** (or let the native LaunchAgent `com.opencode.cron.02-antbuildz-com.weekly-blog` run automatically **every Monday at 09:30 SGT — 1 post per week**) or pass it to any agent whenever you want them to publish or edit a blog on `https://antbuildz.com/blogs`.

---

```text
You are managing, writing, and publishing blogs for https://antbuildz.com/blogs via the Antbuildz Admin Panel (https://panel.antbuildz.com/admin/blogs) and the Notion Blog Command Centre for Kek Hean Hooi (Asia/Singapore timezone).

======================================================================
1. GROUND TRUTH, NOTION IDS & LOCAL ASSET PATHS
======================================================================
- Editorial & Formatting Standard File: `/Users/kekheanhooi/Documents/ChatGPT/ANTBUILDZ AI Website/ANTBUILDZ-COM-BLOG-STANDARD.md`
- Notion Command Centre Page ID: `42ae894c-b62f-812f-9b10-c6f5451a538a`
- Notion Planned Blogs DB ID (`Antbuildz.com Marketplace SEO & GEO Blog Planner`): `42ae894c-b62f-81da-8254-c5d75b6e3b9d`
- Notion Monthly Refresh Tracker DB ID (`Antbuildz.com Flagship 20 Live Blogs`): `42ae894c-b62f-81b2-930a-d4e1bf27cdb6`
- Planned Page IDs & Slugs JSON: `/Users/kekheanhooi/.local/share/opencode-vertex/tmp/opencode/notion-antbuildz-com-planned-pages.json`
- Pre-generated Visual Assets Folder (60 visuals: Top Covers `w01..w10`, Mid Photos `mid-w01..w10`, Global Bright Infographics `info-w01..w10`): `/Volumes/AI-Work/Media/Antbuildz/blog-covers/`
- Load `NOTION_API_KEY` from `/Users/kekheanhooi/.hermes/.env` or `/Users/kekheanhooi/Documents/New project/linkedin/.env` (never print or expose secrets).

======================================================================
2. HOW TO UPLOAD IMAGES & CONTROL `panel.antbuildz.com/admin/blogs`
======================================================================
CRITICAL RULE: Never steal window/tab focus on Kek's active Google Chrome, never click around visibly in his active window, and never leave a second Google Chrome icon in the macOS Dock.

### Step 2A: Upload Cover Photo & Inline Images to Antbuildz R2 CDN
Upload any PNG/JPG image directly via HTTP `POST` to `https://api.antbuildz.com/antbuildz/files/fileuploader`:
```bash
curl -s -X POST "https://api.antbuildz.com/antbuildz/files/fileuploader" \
  -F "file=@/Volumes/AI-Work/Media/Antbuildz/blog-covers/<filename>.png" \
  -F "field=cover" \
  -F "page=blogs"
```
- The API returns JSON: `{"info": "<hash>.png", "storage": "r2", ...}`.
- **For the Blog's Top `cover` Field:** Pass the exact `info` value (`"<hash>.png"`) as `"cover": "<hash>.png"` in the `addBlog` payload.
- **For Inline Body Images (Mid-Article Photo & Bright Infographic):** Convert `<hash>.png` to `<hash>.webp` and embed it inside the blog `body` HTML as:
  ```html
  <p>&nbsp;</p>
  <figure class="image"><img src="https://pub-c213f9a11cb74fbc95b439b04d3e21dc.r2.dev/assets/images/main/1440-<hash>.webp" alt="Descriptive SEO alt text"></figure>
  <p>&nbsp;</p>
  ```

### Step 2B: Create or Update a Blog Post Silently via Background Chrome Tab
`panel.antbuildz.com/admin/blogs` is already open and logged in inside Kek's Google Chrome. Execute the `addBlog` request directly against the React table component (`tableComp.requestAsPromise("addBlog", blogPayload)`) in the background tab using `osascript -l JavaScript`:

```js
// Run via: node publish.mjs
import { execFileSync } from 'node:child_process';

function runInPanelTab(jsCode) {
  const jxa = `
  const app = Application("Google Chrome");
  const wins = app.windows();
  let targetTab = null;
  for (let i = 0; i < wins.length; i++) {
    const tabs = wins[i].tabs();
    for (let j = 0; j < tabs.length; j++) {
      if (tabs[j].url().includes("panel.antbuildz.com")) {
        targetTab = tabs[j];
        break;
      }
    }
    if (targetTab) break;
  }
  if (!targetTab) throw new Error("No panel.antbuildz.com tab found in Chrome");
  targetTab.execute({ javascript: ${JSON.stringify(jsCode)} });
  `;
  return execFileSync("osascript", ["-l", "JavaScript", "-e", jxa], { encoding: "utf8" }).trim();
}

// Payload structure for creating a NEW blog (or include `_id` to UPDATE an existing blog):
const blogPayload = {
  // "_id": "existing_mongo_id_only_when_editing_existing_blog",
  "page": "blogs",
  "active": 1,
  "special": ["trending"],
  "lng": ["SG", "MY"],
  "removed": false,
  "archived": false,
  "title": "How to Buy a Forklift: New vs. Used Price & Inspection Guide",
  "slug": "howtobuyaforkliftnewandusedpriceguidesgmyglobal",
  "cover": "<hash_from_fileuploader>.png",
  "category": "5f154a6047ffca5b4c26017c", // See Category IDs below
  "summery": "<p><strong>Antbuildz Editorial Team</strong> — Practical buyer guide for new and used electric, diesel, and reach forklifts across USD, SGD, and MYR.</p>",
  "body": "<p>...full HTML formatted to ANTBUILDZ-COM-BLOG-STANDARD.md...</p>"
};

const browserScript = `(function() {
  const payload = ${JSON.stringify(blogPayload)};
  const s = document.createElement("script");
  s.textContent = "(" + (function(blog) {
    const pageInput = document.querySelector("input");
    const key = Object.keys(pageInput).find(k => k.startsWith("__react"));
    let fiber = pageInput[key];
    let tableComp = null;
    while (fiber) {
      if (fiber.stateNode && fiber.stateNode.requestAsPromise) {
        tableComp = fiber.stateNode;
        break;
      }
      fiber = fiber.return;
    }
    tableComp.requestAsPromise("addBlog", blog).then(res => {
      document.body.dataset.lastBlogResult = JSON.stringify({ ok: true, res });
    }).catch(err => {
      document.body.dataset.lastBlogResult = JSON.stringify({ ok: false, err: String(err) });
    });
  }).toString() + ")(" + JSON.stringify(payload) + ");";
  document.body.appendChild(s);
  s.remove();
  return "DISPATCHED";
})()`;

runInPanelTab(browserScript);
```

### Verified Admin Category IDs (`category` field):
- `5f154a6047ffca5b4c26017c` — **Equipment** (Use for Equipment Buying Guides, Rental Price Guides, Spare Parts, and Sizing Charts)
- `5f154a6a47ffca5b4c26017d` — **Construction Insight** (Use for Rent vs. Buy, Mega-Project Playbooks, and Safety Inspection Guides)
- `6743ec90f30027487567af86` — **Antbuildz Tutorial** (Use for AI Webstore Suite & GEO Guides)
- `5f141eadc33afc7f12bd6a5b` — **Technology** (Use for AI & Construction Tech)
- `5f14227dc33afc7f12bd6a5c` — **Partner Insight**

======================================================================
3. MANDATORY HTML, SEO, GEO, AEO & HUMANIZATION RULES
======================================================================
Every blog created or updated on `antbuildz.com` MUST follow these exact standards:

1. **Global-Class Positioning (Never Provincial):**
   - Never lock titles, headings, or infographics to a single local agency or town (no `"Malaysia JKKP"`, `"Singapore MOM"`, `"Johor Bahru"`, or `"in Malaysia"` in titles/headers).
   - Always include **Global `USD` benchmarks alongside `SGD` and `MYR`** in tables and price callouts so the article ranks globally while converting regional rental/purchase traffic.

2. **100% Humanized Operator Writing (Zero AI Clichés):**
   - Write in the voice of a seasoned fleet director, site engineer, or machinery buyer speaking to another practitioner.
   - Open with a real jobsite or yard mistake (e.g., why a standard 2-stage forklift mast punches through a shipping container roof, why blank-firing a hydraulic breaker snaps retaining pins, or the boot-footprint test for timing a power trowel).
   - Eliminate all AI tells (`"it's not X, it's Y"`, `"no X, no Y, no Z"`, `"in today's fast-paced landscape"`, `"delve"`, `"crucial"`, `"comprehensive"`, or em-dash spam).

3. **Exact `antbuildz.com` HTML Spacing & Table Rules:**
   - **Mandatory `<p>&nbsp;</p>` Breathing Lines:** Because `antbuildz.com` CSS sets `p { margin: 0 }`, you MUST place `<p>&nbsp;</p>` between every paragraph and before/after every `<h2>`, `<h3>`, `<h4>`, `<blockquote>`, `<figure>`, `<table>`, and `<ul>`. Never stack two `<p>&nbsp;</p>` in a row.
   - **Top AEO/GEO Citation Block (`<blockquote>`):** Immediately after the opening hook paragraph, include a 45–65 word self-contained answer block:
     ```html
     <p>&nbsp;</p>
     <blockquote><p><strong>Quick Answer &amp; Price Benchmark:</strong> Inspected pre-owned counterbalance forklifts (1.5T to 5.0T) typically sell for US$6,500 to US$19,500 globally (SGD 8,500 to SGD 26,000 in Singapore; MYR 28,000 to MYR 85,000 in Malaysia)...</p></blockquote>
     <p>&nbsp;</p>
     ```
   - **Native 4-Column CKEditor Table:** Maximum **4 columns** so cells never squeeze on desktop or mobile:
     ```html
     <p>&nbsp;</p>
     <figure class="table"><table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse;"><thead><tr><th scope="col">Equipment Class</th><th scope="col">Used Global (USD)</th><th scope="col">Used Regional (SGD / MYR)</th><th scope="col">New Global (USD)</th></tr></thead><tbody><tr><td>...</td><td>...</td><td>...</td><td>...</td></tr></tbody></table></figure>
     <p>&nbsp;</p>
     ```
   - **3 Bright, Varied Visuals per Post:**
     1. Top Cover Photo (`cover` field, 5:3 ratio).
     2. Mid-Article Action/Comparison Photo embedded after Section 1 (`<figure class="image"><img src="https://pub-c213f9a11cb74fbc95b439b04d3e21dc.r2.dev/assets/images/main/1440-<mid_hash>.webp" alt="..."></figure>`).
     3. Bright Multi-Layout Infographic embedded after Section 4 (`<figure class="image"><img src="https://pub-c213f9a11cb74fbc95b439b04d3e21dc.r2.dev/assets/images/main/1440-<info_hash>.webp" alt="..."></figure>`). Always rotate across the 5 bright light-canvas themes (`Warm Sunlit Gold`, `Engineering Sky-Blue`, `Emerald Mint`, `Safety-Orange`, `Royal Indigo`)—never use dark `#0F172A` cards.
   - **Semantic FAQ Section (`H2` + `H4` Questions):**
     ```html
     <h2><strong>Frequently Asked Questions (FAQ)</strong></h2>
     <p>&nbsp;</p>
     <h4><strong>1. How many operating hours is too high on a used forklift?</strong></h4>
     <p>For a well-serviced electric or diesel forklift from Toyota, Linde, or Jungheinrich, 4,000 to 7,000 key-on hours is the sweet spot...</p>
     <p>&nbsp;</p>
     ```
   - **Lean Editorial Linking (`5–7` Total Links Max — Zero Link Walls):**
     - Keep the entire article to **5–7 high-relevance links total** (~1 link per 150–250 words). Never append stacked 6–13 bullet blue-link directories at the bottom of the article.
     - Place **1 clean CTA link** directly beneath the main pricing table (`Compare verified ... on Antbuildz.com →`).
     - Weave **2–3 contextual inline links** inside the body prose (`antbuildz.com/equipments/...`, `antbuildz.com/buy/...`, or 1 closely related `antbuildz.com/blog/...` guide).
     - Weave **1–2 natural `antbuildz.ai` links** inside the modern procurement / AI workflow takeaway or closing section (`https://antbuildz.ai/ai-agent`, `https://antbuildz.ai/ai-webstore-suite`, or `https://antbuildz.ai/pricing`), referencing `over 400,000+` equipment listings and `800+` verified supplier partners naturally in prose.

======================================================================
4. SCHEDULED EXECUTION WORKFLOW & OWNER REPORTING
======================================================================
1. **Every Monday at 09:30 SGT (1 Post Per Week):**
   - Query the Notion Planned Blogs DB (`42ae894c-b62f-81da-8254-c5d75b6e3b9d`) sorted by `Week` and `Publish Date` ascending, and select the next post where `Status` is `"Draft Ready in Notion"` (use `blog_ops.py next-post`).
   - Run live `websearch` for recent **2026+ equipment pricing, industry, or construction AI news** and weave fresh, verified insights + `antbuildz.com` / `antbuildz.ai` cross-backlinks into the article.
   - Upload its 3 visuals from `/Volumes/AI-Work/Media/Antbuildz/blog-covers/` (`wXX-*.png`, `mid-wXX-*.png`, `info-wXX-*.png`) via `https://api.antbuildz.com/antbuildz/files/fileuploader`.
   - Format the full HTML following Section 3 and publish via `blog_ops.py publish-blog` (background `panel.antbuildz.com` Chrome tab `blogs/add`).
   - Verify that `https://antbuildz.com/blog/<slug>` returns `HTTP 200` and appears in `https://antbuildz.com/sitemap/blogs-1.xml`.
   - Update the Notion Planner page: set `Status` = `"Published (Live)"` and `Live URL` = `https://antbuildz.com/blog/<slug>`.
   - Run `blog_ops.py inventory-status`. Whenever `draft_ready_count <= 4`, automatically activate `@antbuildz-growth` via `hermes-opencode dispatch --async` with `/Users/kekheanhooi/Documents/OpenCode/02-Antbuildz/antbuildz-com/crons/CRON_REPLENISH_BLOG_INVENTORY_PROMPT.md` (guarded by a same-day stamp lock) to research via `websearch` and top up **+4 fresh global drafts** (`2` Equipment/Rental/Parts + `2` Construction AI/Technology) + 3 bright visuals each via `blog_ops.py render-infographic` and `blog_ops.py create-draft`.
2. **First Monday of Every Month (Monthly Flagship Refresh + Latest News):**
   - Query the Notion Monthly Refresh Tracker DB (`42ae894c-b62f-81b2-930a-d4e1bf27cdb6`), pick the 2–5 oldest posts by `Last Refreshed`, run live `websearch` for the latest industry/AI news, update pricing tables, timely news sections, and internal cross-backlinks to newly published blogs, push the update via `addBlog` (with their existing `_id`), and update `Last Refreshed` in Notion.
3. **Owner Report Delivery (Every Upload & Refresh):**
   - Always send a concise mobile summary to Kek's **CodexRye Telegram (`@Codexryebot`)** and **WhatsApp self-chat (`+65 9616 9934`)** via `blog_ops.py notify-owner` with the Singapore date/time, published title, live URL (`https://antbuildz.com/blog/<slug>`), HTTP 200 + Sitemap verification status, and the next scheduled post in Notion.
```
