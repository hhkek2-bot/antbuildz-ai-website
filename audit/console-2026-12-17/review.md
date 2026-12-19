# AI Agent Console navigation review
17 December 2026 · Signed-in Antbuildz workspace · Read-only UX audit

## Decision

Keep the sidebar and the active agent selector. Make it obvious whether a change affects **this agent**, **every agent in the workspace**, or **the signed-in person**. Today the selected agent appears to own company information, chat branding and team access. The screens themselves say those are shared.

## Resolve before changing labels

[Product Data](https://aiconsole.antbuildz.com/app/catalogs) opens **Catalogs**. Its description says “AI search across all tenants”. [Knowledge Base](https://aiconsole.antbuildz.com/app/knowledge) also invites product information. Both offer **Upload knowledge**. A sales manager with a private dealer price list cannot make an informed choice.

- Confirm who can add, search and reuse each type of source. The interface alone does not prove that data is shared.
- If this is a platform library, put publishing in platform administration. Give customers a read-only **Shared catalogue** only if browsing or selecting it is useful. Keep private material in Knowledge Base with its actual audience visible before upload.
- If the sources are private and have identical behaviour, combine them in Knowledge Base and make **Product catalogues** a filter. Keep a separate **Products** menu only for a distinct job such as managing individual products or stock.
- Display a plain-language audience next to the upload action and again in the upload form. Use “Only this agent” or “All agents in this workspace” only where verified.

## Proposed sidebar for a returning team

| Group | Items in order | Why |
|---|---|---|
| Home | Overview | Entry point for setup progress and daily work |
| Customer activity | Conversations · Leads · Quotations · Customer sign-ins | Keep customer records together. Move the two sales outcomes next to each other. |
| Agent | Agent setup · Knowledge base · Test agent · Share & install | Keep the selected agent immediately above these tools. Show the agent name on each destination. |
| Workspace | Company profile · Chat appearance · Team & access · Notifications · Billing & usage | Shared business details, customer-facing branding and administration |
| Personal menu | My account → Sign-in & security · Sign out | Password changes belong to the signed-in person. Keep any existing personal options here. |

Use the Overview checklist for first-time ordering. Avoid another permanent menu level. If sidebar height is limited, combine Team & access and Notifications as tabs in **Workspace settings**. Keep the usage meter linked to Billing & usage and label the unit.

The current bottom **Account** menu switches workspaces as well as offering Settings and Log out. Show the current workspace name on its trigger, label the list **Switch workspace**, and put **My account** and **Log out** below a divider. Keep the workspace name visible when the active agent changes. The proposed personal menu is this existing control, not an extra sidebar group.

## Agent setup

[Agent Setup](https://aiconsole.antbuildz.com/app/setup) has three tabs today. **Essentials** begins with the agent name and ends with a workspace membership list. With eleven suggested prompts in the reviewed agent, simple tasks such as changing working hours require scrolling past a large amount of unrelated content.

| Proposed tab | Contents | Copy and interaction |
|---|---|---|
| Identity & tone | Agent name, avatar, displayed role and communication tone | Move the displayed role out of welcome screen configuration. Keep tone here once. |
| Welcome screen | Quick start options and rotating composer text | Use **Suggested questions** and **Message box prompts**. Show an example of where each appears. |
| AI rules | Subject boundaries, excluded topics, language and response style | Change **Knowledge domain limitation** to **Topics this agent can answer**. Keep the current plain-language examples. |
| Human handover | Handover triggers, working days, hours, time zone, after-hours behaviour and contact details used for handover | Put triggers and hours together. Explain what the customer sees when nobody is available. Label public contact details clearly. |

If public contacts or hours are actually shared, edit those defaults in Company profile and show a linked summary here. Do not create duplicate editable copies. For mobile, use a section selector or wrapping layout so all four sections remain discoverable. Keep a single clear save status and tell users whether Save applies to the tab or the whole agent.

Move **Chat Theme** to **Workspace → Chat appearance**. Its own description says it applies across customer chat terminals in the workspace. Keep a link from Welcome screen, with a visible “All agents in this workspace” label if confirmed. Its current help text directs users to AI Rules for tone, while the tone selector is in Essentials.

Move **Team & Sharing** to **Team & access**. The same people appear in [Settings](https://aiconsole.antbuildz.com/app/settings) under Team Permissions. If this view only displays people for the current role, call the list **Team members**. Do not imply that every viewer can change permissions.

## Menu and screen copy

| Today | Proposed | Evidence and action |
|---|---|---|
| Active Agent → Company Profile | Workspace → Company profile | The page says it applies to every agent and the logo also appears on the Webstore. Mention both before saving. |
| Knowledge Base → Build your AI Agent’s knowledge | Knowledge base | Match the page title to navigation. Use the current explanatory sentence underneath. Change **Upload knowledge** to **Add source**, since users can also crawl a website. |
| Product Data → Catalogs → Upload knowledge | Resolve scope first | Knowledge Base already has **Product Knowledge**. The separate dialog skips step 1, asks for a category, shows **2. Add a source** and then **Adding to Website Content**. Correct the destination, remove redundant numbering and verify the stored category. |
| Design and Deploy | Remove group | Neither item designs the chat. Keep **Test agent** next to **Share & install**. Keep the contextual Test agent shortcut on setup. |
| Deploy | Share & install | The page offers a chat link and website widget code. Add a matching page title above both choices. Put the long snippet behind **Show code** and keep **Copy code** visible. Move the public chat address here with a shortcut from setup. |
| Run and Improve | Customer activity | The pages list interactions and records. They do not describe an optimisation workflow. |
| Conversations | Keep | Use for transcripts. Retain the direct link from Overview. |
| Leads | Keep with a definition | Current description counts people who engaged in chat. Explain that inclusion rule next to the total. If these are simply all chat participants, use **Chat contacts** and reserve **Leads** for a defined sales signal. |
| User Activity | Customer sign-ins | Includes registration and login. Use **Sign-ups & sign-ins** as the table heading or explanatory line. “User” can also mean a team member. |
| User Quotations | Quotations | Add “Quotes customers generated on your website or Webstore.” These are generated documents, not requests for a quote. |
| Settings → Account security | My account → Sign-in & security | The password belongs to a person and is shared with Antbuildz sign-in. Keep that warning. |
| Settings → Email Alerts | Workspace → Notifications | The screen names all team members including invitees and says the new-conversation alert is always on. Show the recipients and mandatory status directly. Verify intended recipients before promising notification preferences. |
| Billing → AI Billing | Billing & usage → Plan & usage | Keep Payment history and Payment methods. Change the meter to **AI credits remaining** if it uses the same unit as Billing. |

## Overview and return visits

The reviewed workspace has an active agent marked **Ready to share**, yet the first heading is **Build Your AI Agent**. The five steps end in **Monitor**, which has no matching menu entry.

- **First visit** — Start with Company profile when it is missing. Use the same destination names across the checklist and sidebar. Finish with **View conversations** if that is where the link goes.
- **Returning team** — Lead with Conversations and Leads, then show the active agent and its status. Keep the checklist accessible as **Setup guide**. Avoid implying that a chat link being available proves a widget was installed.
- **Consistency** — Use sentence case for navigation, tabs and actions. Keep AI in the product name and AI rules. Use British English for catalogue, behaviour and enquiries.

## Release priorities and checks

1. **Before further catalogue uploads** — Resolve the audience and category mismatch. Use non-sensitive test fixtures in a controlled test workspace to verify where content appears. Confirm what another workspace can access with the product owner and engineering team.
2. **Next UI fix** — At 390 × 844, Working Days lays out Sunday from approximately x398 to x451. The main content measures 451px wide. Wrap weekdays across two rows and give each a 44px touch target. At 1024px the row fits. Verify every day is reachable without horizontal scrolling at 320, 360 and 390px.
3. **Navigation pass** — Separate personal, workspace and agent controls. The measured sidebar items are 30px high and the setup tabs 32px. Use the Console standard of 36px desktop sidebar rows and 44px touch rows. Give the icon-only hamburger an accessible name such as **Open navigation** and expose its expanded state.
4. **Check with users before rollout** — Ask a sales coordinator to find a generated quotation and a chat transcript. Ask an administrator to change Saturday handover hours, identify who sees a theme change, find team access and choose where a private product PDF belongs. Record the first click and any wrong turns. A participant should be able to predict who sees a change before saving.

## Evidence and limits

Reviewed all 13 sidebar destinations in one signed-in workspace, the account switcher, three setup tabs and both source dialogs. [Desktop setup screenshot](../../tmp/console-ux-1217/setup-sm.png) at 1521 × 957, supplied as a scaled crop. Compact checks used same-origin 390 × 844 and 1024 × 844 layout frames with DOM measurements, without a physical-device or completed drawer animation test. The review used the operational Console design system. It did not change settings, submit chat messages, upload files, test permissions, make purchases or verify backend sharing. These recommendations are a proposed structure, not deployed changes or usability study results.
