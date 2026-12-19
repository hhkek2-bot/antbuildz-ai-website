# Antbuildz.com Blog — Tech Team Code Handoff (`pages/blog/[slug].js` & `/public/llms.txt`)

> All 187 blog database records have already been updated and verified via `panel.antbuildz.com/admin/blogs`.  
> The 4 small Next.js code items below complete the server-side HTML and structured-data layer in the `antbuildz.com` repository.

---

## 1. Fix Empty `<title>` & Meta Description Attribute in `pages/blog/[slug].js`

In `pages/blog/[slug].js`, `<title>` currently passes an array child (`["Antbuildz | ", this.props.data?.title]`) which renders as `<title data-next-head=""></title>` in SSR, and the meta description uses `property="description"` instead of `name="description"`.

**Replace the `<Head>` title & description lines with:**
```jsx
<title>{`${this.props.data?.title || "Equipment Blog"} | Antbuildz.com`}</title>
<meta name="title" content={this.props.data?.title || ""} />
<meta
  name="description"
  content={(0, m.stripHtml)(this.props?.data?.summery || this.props?.data?.shortDescription || "").result.slice(0, 160)}
/>
<meta name="twitter:card" content="summary_large_image" />
<meta
  name="twitter:image"
  content={r.cd + "thumb-" + this.props.data?.cover?.replace(/\.(png|jpe?g)$/i, ".webp")}
/>
<link
  rel="canonical"
  href={`https://antbuildz.com/blog/${this.props.data?.slug || this.props.slug}`}
/>
```

---

## 2. Link `/blogs` & Related Article Cards Directly to `/blog/${e.slug}`

In `pages/blogs/[page].js` and `pages/blog/[slug].js` (*Related Articles*), change card links from `/blog/${e.title.replace(/ /g, "_")}?id=${e._id}` to:
```jsx
href={e.slug ? `/blog/${e.slug}` : { pathname: `/blog/${e._id}`, search: `id=${e._id}` }}
```
Also fix the Related Articles date field in `pages/blog/[slug].js` from `o()(e.date).format("DD MMM , YYYY")` to:
```jsx
o()(e.cDate || e.date).format("DD MMM , YYYY")
```

---

## 3. Add `BlogPosting` JSON-LD Schema & Table Font-Size Rule

1. In `pages/blog/[slug].js`, inject a `<script type="application/ld+json">` inside `<Head>` with `@type: "BlogPosting"`, `headline: data.title`, `datePublished: data.cDate`, `dateModified: data.uDate || data.cDate`, `description: stripHtml(data.summery || "").result`, and `publisher: { "@type": "Organization", "name": "Antbuildz.com", "url": "https://antbuildz.com" }`.
2. In global CSS, add:
   ```css
   .page-loader table {
     font-size: 14px;
     width: 100%;
   }
   ```

---

## 4. Add `/public/llms.txt` at `https://antbuildz.com/llms.txt`

Publish a static `/public/llms.txt` file listing Antbuildz.com's core Singapore Rental (`/equipments`), Malaysia Rental (`/equipments/malaysia`), Buy & Spare Parts (`/buy`), Master Equipment Pricing Guides (`/blogs`), WhatsApp RFQ contacts (`SG: +65 8831 8705`, `MY: +60 11-2134 3875`), and the official global AI platform (`https://antbuildz.ai`).
