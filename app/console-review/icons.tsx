import type { ReactNode } from 'react';
const paths: Record<string, ReactNode> = {
 'Company Profile':<path d="M3 21h18M5 21V3h10v18m0-13h5v13M8 7h4m-4 4h4m-4 4h4"/>,
 Leads:<><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2m3-14v6m-3-3h6"/></>,
 Quotations:<path d="M5 2h10l4 4v16H5ZM9 9h6m-6 4h6m-6 4h4"/>,
 'Customer Sign-ins':<path d="M14 3h7v18h-7M2 12h14m-5-5 5 5-5 5"/>,
 Settings:<path d="M3 7h6m4 0h8M3 17h10m4 0h4M9 4h4v6H9Zm4 10h4v6h-4Z"/>,
 'Billing & Usage':<><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></>,
 
  Overview: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  'Test Agent': <path d="m8 4 12 8-12 8Z"/>,
  'Agent Setup': <><path d="M12 3v3M9 3h6M3 12H1m22 0h-2"/><rect x="3" y="6" width="18" height="15" rx="4"/><path d="M8 11v2m8-2v2m-8 4h8"/></>,
  'Knowledge Base': <><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/></>,
  'Product Data': <><path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10v10M3 7l9 5 9-5M7 4l10 6"/></>,
  Conversations: <path d="M21 11a9 9 0 0 1-9 9H4l-3 3 1-8a9 9 0 1 1 19-4ZM7 10h10M7 14h6"/>,
  Deploy: <><path d="M14 4c3-2 6-2 7-1 1 3-1 7-4 10l-6 4-4-4ZM7 13H3l3-6 5-1m6 7 1 5-5 3v-4M4 17l-2 5 5-2"/><circle cx="16" cy="7" r="1"/></>,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  search: <><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  help: <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3v2m0 3h.01"/></>,
};
export function Icon({ name }: { name: string }) { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.Overview}</svg>; }
