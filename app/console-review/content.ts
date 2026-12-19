export const groups = [
  ['', 'Overview'],
  ['Active agent', 'Company Profile'],
  ['Build your agent','Agent Setup','Knowledge Base','Product Data'],
  ['Design and deploy','Test Agent','Deploy'],
  ['Run and improve','Conversations','Leads','Customer Sign-ins','Quotations'],
  ['Account','Settings','Billing & Usage']
];

export const tabs = ['General','AI Rules','Chat Appearance'];
export const records: Record<string,string[][]> = {
  Conversations: [
    ['Mei Chen','Northline Works','Open','Can I rent a 10 m scissor lift for two weeks?','Which site and dates should our team check?'],
    ['Ravi Das','Cedar Logistics','Follow-up','Do you have a narrow aisle forklift?','Our team will check the aisle width and load requirements.'],
    ['Sarah Ong','Fieldstone','Closed','Where can I find the rental terms?','You can request a copy from the rental desk.']
  ],
  Leads: [
    ['Mei Chen','Northline Works','New','Requested a two-week lift rental','Confirm dates and delivery location.'],
    ['Ravi Das','Cedar Logistics','Contacted','Asked about warehouse equipment','Awaiting aisle dimensions.']
  ],
  Quotations: [
    ['Q-1042','Northline Works','Webstore','10 m electric scissor lift','14 days · 1 unit · Requested by Mei Chen'],
    ['Q-1041','Fieldstone','Website','3 t forklift','7 days · 2 units · Requested by Sarah Ong']
  ],
  'Customer Sign-ins': [
    ['Sarah Ong','Fieldstone','Sign-up','17 Dec · 09:12 SGT','New Webstore registration'],
    ['Mei Chen','Northline Works','Sign-in','16 Dec · 15:22 SGT','Returning Webstore customer']
  ],
  'Product Data': [
    ['Electric scissor lift','SL-10','Access','10 m working height','Illustrative product record · Electric drive'],
    ['Warehouse forklift','FL-30','Handling','3 t rated capacity','Illustrative product record · Electric drive']
  ]
};
export const sources = [
  ['Rental terms.pdf','Document','Terms & Conditions','Sample rental and delivery terms'],
  ['Equipment catalogue.pdf','Document','Product Knowledge','Scissor lifts and forklifts'],
  ['Delivery questions','Text','FAQ','Sample answers about site access']
];
// Priority, task, observed issue, proposed behaviour, acceptance check.
export const notes: [string,string,string,string,string][] = [
 ['P1','Group the sidebar by task','Design and Deploy contains testing and installation. Run and Improve contains customer records. Neither heading predicts all the links underneath.','Use Test & Deploy and Customer Activity. Keep each destination one click away.','Find a quotation and then open Test Agent without expanding a group.'],
 ['P1','Keep three setup tabs','Essentials contains everything from avatar selection to team membership. A fourth tab would add another stop.','Use General for identity and welcome content, AI Rules for behaviour and Chat Appearance for branding.','Change a name and suggested question without leaving General.'],
 ['P1','Show the customer view','Agent role appears under welcome configuration even though it also appears under the name in chat.','Keep the role with the welcome screen and make it easy to check the name and avatar in Test Agent.','Edit the role and check the chat header in Test Agent.'],
 ['P2','Explain chat prompts','Quick start options and conversation placeholders sound similar. One is clickable and the other is a hint.','Use Suggested questions and Message box prompt. Show both in context.','Check that a visitor can tell a suggested question from an input hint.'],
 ['P1','Describe answer boundaries','Knowledge domain limitation is difficult to interpret when setting up a sales agent.','Ask which topics the agent can answer and which need a person. Keep reply language nearby.','Find where to exclude final pricing without changing the knowledge library.'],
 ['P1','Keep handover and hours together','Rules and availability sit in different tabs. At 390px the Sunday button starts outside the screen.','Place triggers, working hours and the after-hours response together. Wrap the days on narrow screens.','Change Saturday hours and verify Sunday is reachable at 360px.'],
 ['P1','Identify shared branding','The theme is inside one agent but the screen says it applies across the workspace.','Keep it here for convenience and label the scope before editing. Keep tone in General.','Identify which chats will change before saving a colour.'],
 ['P1','Give team access one home','Team & Sharing repeats people listed in Settings. A user may assume membership applies to one agent.','Keep one list in Settings with workspace roles. Remove it from General.','Find the workspace owner from Settings without opening Agent Setup.'],
 ['P1','Explain notification recipients','Email Alerts mentions invited users and shows an always-on alert. A personal toggle would suggest the wrong scope.','Display recipients and mandatory status. Confirm invitation behaviour before release.','Check who receives new conversation alerts and whether they can be disabled.'],
 ['P0','Confirm who can use uploads','Product Data opens Catalogs and mentions search across all tenants. Its upload form starts at step 2 and says Website Content. This does not prove sharing.','Verify access and category mapping in a controlled workspace. Keep structured records separate only if they serve a distinct purpose.','Confirm which workspaces can retrieve a test source, then verify the saved category.'],
 ['P0','Clarify where a catalogue belongs','Knowledge Base offers Product Knowledge while Product Data also offers Upload knowledge. A private price list could be misdirected.','Show the intended audience before adding a source. Combine duplicate private libraries if their behaviour matches.','Use a synthetic catalogue to verify its audience. Do not infer privacy from the label.'],
 ['P2','Make the source action inclusive','Upload knowledge suggests a file is required even when adding a website or text.','Use Add source and let users select a category and input method in one place.','Add a text example and filter the list by its category.'],
 ['P1','Prioritise returning teams','The Overview still leads with onboarding for an active agent. Monitor has no matching sidebar destination.','Lead with customer activity and keep setup steps in a collapsible guide. Expand it for a new workspace.','Open conversations directly from the first row of metrics.'],
 ['P1','Clarify company scope','Company Profile sits under Active Agent even though the company details are shared.','Make it the first build step and explain the shared scope above the form.','Check that a user can predict who sees an edited company description.'],
 ['P2','Keep testing close to editing','Testing often reveals a wording or knowledge gap. Navigating away can interrupt setup.','Use the same test conversation from setup and Test Agent. Preserve unsaved edits when switching views.','Try a suggested question and return to the same setup tab.'],
 ['P2','Separate link and installation','The chat address is repeated under identity and Deploy displays a long code block.','Keep sharing and installation in Deploy. Reveal code on demand.','Copy a sample link without opening installation instructions.'],
 ['P2','Review a conversation in context','The Conversations page is for transcripts. Teams also need to know what to do next.','Keep the customer, messages and follow-up status together.','Filter for a follow-up and inspect the conversation in place.'],
 ['P1','Define a lead','The current description counts engaged chat users. A sales team may interpret this as qualified demand.','State the inclusion rule and distinguish a contact from a qualified opportunity.','Verify the rule with the business owner before changing reporting.'],
 ['P2','Use Quotations','User Quotations obscures whether these are requests or generated documents.','Use Quotations and show requester and source on each record.','Find a Webstore quotation and identify the requester.'],
 ['P2','Describe sign-in events','User Activity could mean staff actions, page views or messages. The page lists customer registration and login events.','Use Customer Sign-ins and include both event types in the description.','Filter registrations separately from returning customers.'],
 ['P1','Label usage consistently','Usage Remaining gives a ratio without a unit. AI Billing repeats the page label.','Show the unit and link the meter to Plan & Usage. Confirm the production unit with billing.','Verify the same sample balance appears in both places.'],
 ['P1','Separate account and workspace','The Account menu also switches workspaces. A password belongs to the person while alerts apply to the workspace.','Identify the current workspace in the menu and label personal security separately inside Settings.','Find sign-in security without mistaking it for a team setting.']
];
