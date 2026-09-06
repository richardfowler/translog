/* TransLog v3 — app.js | imediato nexway */
'use strict';

/* ── Ícones (Lucide, embutidos como SVG inline) ── */
const ICONS = {
  "layout-dashboard": `<rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" />`,
  "users": `<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" />`,
  "truck": `<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" /><path d="M15 18H9" /><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" /><circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" />`,
  "map": `<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" /><path d="M15 5.764v15" /><path d="M9 3.236v15" />`,
  "wallet": `<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" /><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />`,
  "receipt": `<path d="M12 17V7" /><path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8" /><path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z" />`,
  "folder-kanban": `<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" /><path d="M8 10v4" /><path d="M12 10v2" /><path d="M16 10v6" />`,
  "clipboard-list": `<rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" />`,
  "message-square": `<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />`,
  "dollar-sign": `<line x1="12" x2="12" y1="2" y2="22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />`,
  "graduation-cap": `<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" /><path d="M22 10v6" /><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />`,
  "scroll": `<path d="M19 17V5a2 2 0 0 0-2-2H4" /><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3" />`,
  "building-2": `<path d="M10 12h4" /><path d="M10 8h4" /><path d="M14 21v-3a2 2 0 0 0-4 0v3" /><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" /><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />`,
  "help-circle": `<circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" />`,
  "settings": `<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><circle cx="12" cy="12" r="3" />`,
  "user-check": `<path d="m16 11 2 2 4-4" /><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />`,
  "medal": `<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15" /><path d="M11 12 5.12 2.2" /><path d="m13 12 5.88-9.8" /><path d="M8 7h8" /><circle cx="12" cy="17" r="5" /><path d="M12 18v-2h-.5" />`,
  "shuffle": `<path d="m18 14 4 4-4 4" /><path d="m18 2 4 4-4 4" /><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" /><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" /><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />`,
  "hourglass": `<path d="M5 22h14" /><path d="M5 2h14" /><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" /><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />`,
  "user-x": `<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="17" x2="22" y1="8" y2="13" /><line x1="22" x2="17" y1="8" y2="13" />`,
  "bar-chart-3": `<path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" />`,
  "alert-triangle": `<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" />`,
  "id-card": `<path d="M16 10h2" /><path d="M16 14h2" /><path d="M6.17 15a3 3 0 0 1 5.66 0" /><circle cx="9" cy="11" r="2" /><rect x="2" y="5" width="20" height="14" rx="2" />`,
  "x": `<path d="M18 6 6 18" /><path d="m6 6 12 12" />`,
  "eye": `<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" />`,
  "file-text": `<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" />`,
  "search": `<path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" />`,
  "save": `<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" /><path d="M7 3v4a1 1 0 0 0 1 1h7" />`,
  "calendar": `<path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" />`,
  "credit-card": `<rect width="20" height="14" x="2" y="5" rx="2" /><line x1="2" x2="22" y1="10" y2="10" />`,
  "key": `<path d="m2 21 9.6-9.6" /><path d="m7.5 15.5 2.3 2.3a1 1 0 0 1 0 1.4l-2.1 2.1a1 1 0 0 1-1.4 0L4 19" /><circle cx="15.5" cy="7.5" r="5.5" />`,
  "smartphone": `<rect width="14" height="20" x="5" y="2" rx="2" ry="2" /><path d="M12 18h.01" />`,
  "send": `<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" /><path d="m21.854 2.147-10.94 10.939" />`,
  "banknote": `<rect width="20" height="12" x="2" y="6" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" />`,
  "map-pin": `<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" />`,
  "refresh-cw": `<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" />`,
  "lock": `<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />`,
  "thumbs-up": `<path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" /><path d="M7 10v12" />`,
  "thumbs-down": `<path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" /><path d="M17 14V2" />`,
  "lightbulb": `<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" /><path d="M9 18h6" /><path d="M10 22h4" />`,
  "siren": `<path d="M7 18v-6a5 5 0 1 1 10 0v6" /><path d="M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z" /><path d="M21 12h1" /><path d="M18.5 4.5 18 5" /><path d="M2 12h1" /><path d="M12 2v1" /><path d="m4.929 4.929.707.707" /><path d="M12 12v6" />`,
  "pencil": `<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" />`,
  "ban": `<circle cx="12" cy="12" r="10" /><path d="M4.929 4.929 19.07 19.071" />`,
  "ruler": `<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" /><path d="m14.5 12.5 2-2" /><path d="m11.5 9.5 2-2" /><path d="m8.5 6.5 2-2" /><path d="m17.5 15.5 2-2" />`,
  "package": `<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" /><path d="M12 22V12" /><polyline points="3.29 7 12 12 20.71 7" /><path d="m7.5 4.27 9 5.15" />`,
  "sunrise": `<path d="M12 2v8" /><path d="m4.93 10.93 1.41 1.41" /><path d="M2 18h2" /><path d="M20 18h2" /><path d="m19.07 10.93-1.41 1.41" /><path d="M22 22H2" /><path d="m8 6 4-4 4 4" /><path d="M16 18a4 4 0 0 0-8 0" />`,
  "sunset": `<path d="M12 10V2" /><path d="m4.93 10.93 1.41 1.41" /><path d="M2 18h2" /><path d="M20 18h2" /><path d="m19.07 10.93-1.41 1.41" /><path d="M22 22H2" /><path d="m16 6-4 4-4-4" /><path d="M16 18a4 4 0 0 0-8 0" />`,
  "download": `<path d="M12 15V3" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" />`,
  "trash-2": `<path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />`,
  "check-circle": `<path d="M21.801 10A10 10 0 1 1 17 3.335" /><path d="m9 11 3 3L22 4" />`,
  "x-circle": `<circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" />`,
  "arrow-right": `<path d="M5 12h14" /><path d="m12 5 7 7-7 7" />`,
  "paperclip": `<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551" />`,
  "plus": `<path d="M5 12h14" /><path d="M12 5v14" />`,
  "check": `<path d="M20 6 9 17l-5-5" />`,
  "circle": `<circle cx="12" cy="12" r="10" />`,
  "mail": `<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" /><rect x="2" y="4" width="20" height="16" rx="2" />`,
  "inbox": `<polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />`,
  "car": `<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" /><circle cx="7" cy="17" r="2" /><path d="M9 17h6" /><circle cx="17" cy="17" r="2" />`,
  "chevron-right": `<path d="m9 18 6-6-6-6" />`,
  "chevron-down": `<path d="m6 9 6 6 6-6" />`,
  "eye-off": `<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" />`,
  "filter": `<path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z" />`,
  "upload": `<path d="M12 3v12" /><path d="m17 8-5-5-5 5" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />`,
  "cloud-upload": `<path d="M12 13v8" /><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="m8 17 4-4 4 4" />`
};

// Retorna o SVG inline de um ícone Lucide. Uso: icone('truck') ou icone('truck',20,'#fff')
function icone(nome, tamanho, cor) {
  const path = ICONS[nome];
  if (!path) return '';
  const s = tamanho || 18;
  const c = cor ? ` style="color:${cor}"` : '';
  return `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${c}>${path}</svg>`;
}

// ── Estado ────────────────────────────────────────────────
const S = {
  user: null,
  filtroMot: '', filtroGrupoMot: '', filtroRota: '', filtroFin: '', filtroFb: '', filtroFech: '', filtroCartao: '',
  pagMot: 1, pagRota: 1,
  linkConvite: '', linkConviteMot: '',
  filtroOcor: '', ocorrencias: [], fotoOcorrencia: null,
  notificacoes: [], modeloFech: 'last', tabelaFrete: 'geral', fretePrevisto: null,
  hubsFirst: null, minhaOperacao: undefined, fichaCompleta: true,
  operacaoFin: 'last', meusFechamentos: [], descontosAdmin: [], filtroIndic: '',
  fechamentoAberto: null, fechamentoEdicao: null, linhasImportar: null,
  tokenParcial: null,
};
const LIMIT = 15;

// ── ÍCONES LUCIDE — cria os SVGs e observa novos elementos dinâmicos ──
// Nota: o Lucide mantém o atributo data-lucide no <svg> final, então o filtro
// abaixo ignora mutações causadas pelo próprio Lucide (evita loop infinito).
// Tenta criar os ícones imediatamente; se a biblioteca ainda não carregou
// (ex: caiu no CDN de reserva), tenta de novo por alguns segundos.
(function iniciarIconesComEspera(tentativas) {
  if (window.lucide) { lucide.createIcons(); return; }
  if (tentativas <= 0) return;
  setTimeout(() => iniciarIconesComEspera(tentativas - 1), 200);
})(25);
function temIconePendente(node) {
  if (node.nodeType !== 1) return false;
  if (node.matches?.('[data-lucide]') && node.tagName.toLowerCase() !== 'svg') return true;
  return !!node.querySelector?.('[data-lucide]:not(svg)');
}
new MutationObserver(mutations => {
  const novo = mutations.some(m => Array.from(m.addedNodes).some(temIconePendente));
  if (novo && window.lucide) lucide.createIcons();
}).observe(document.body, { childList: true, subtree: true });

// ── INIT ──────────────────────────────────────────────────
// Dropzones de upload (arrastar-e-soltar) — função global, reutilizável em qualquer tela
function configurarDropzone(dropId, inputId) {
  const drop = document.getElementById(dropId);
  const input = document.getElementById(inputId);
  if (!drop || !input) return;
  ['dragover', 'dragenter'].forEach(evt => drop.addEventListener(evt, e => {
    e.preventDefault(); e.stopPropagation(); drop.classList.add('dragover');
  }));
  ['dragleave', 'dragend'].forEach(evt => drop.addEventListener(evt, e => {
    e.preventDefault(); e.stopPropagation(); drop.classList.remove('dragover');
  }));
  drop.addEventListener('drop', e => {
    e.preventDefault(); e.stopPropagation();
    drop.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
      input.files = e.dataTransfer.files;
      input.dispatchEvent(new Event('change'));
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  configurarDropzone('drop-ci-comprovante', 'ci-comprovante');
  configurarDropzone('drop-esp-arquivo', 'esp-arquivo');
  const params   = new URLSearchParams(window.location.search);
  const token    = params.get('token');
  const msToken  = params.get('ms_token');
  const msErro   = params.get('erro');

  // Login com Microsoft retornou um token pronto
  if (msToken) {
    history.replaceState({}, '', '/');
    API.setToken(msToken);
    fetch('/api/auth/me', { headers: { Authorization: 'Bearer ' + msToken } })
      .then(r => r.json())
      .then(({ usuario }) => {
        API.setUser(usuario);
        S.user = usuario;
        toast('ok', `Bem-vindo, ${usuario.nome}!`);
        mostrarApp();
      })
      .catch(() => { iniciarParticulas(); prepararLogin(); });
    return;
  }

  // Login com Microsoft retornou erro
  if (msErro) {
    history.replaceState({}, '', '/');
    iniciarParticulas();
    prepararLogin();
    setTimeout(() => toast('erro', decodeURIComponent(msErro)), 200);
    return;
  }

  // Limpa URL suja (ex: ?email=...&password=...) de tentativas de submit antigas
  if (window.location.search && !token) {
    history.replaceState({}, '', '/');
  }

  if (token) {
    // Mesmo parâmetro, duas telas: /cadastro-motorista é o link que o motorista
    // recebe no WhatsApp; qualquer outro caminho é convite de usuário interno.
    if (window.location.pathname.replace(/\/+$/, '') === '/cadastro-motorista') {
      iniciarCadastroMotorista(token);
    } else {
      iniciarRegistro(token);
    }
  } else if (API.getToken()) {
    S.user = API.getUser();
    // Sessão aberta antes desta versão não tem a lista de permissões guardada.
    // Busca no servidor antes de montar o menu, senão o menu sai errado.
    if (S.user && !S.user.permissoes) {
      API.meuPerfil()
        .then(({ usuario }) => { S.user = { ...S.user, ...usuario }; API.setUser(S.user); })
        .catch(() => {})
        .finally(() => mostrarApp());
    } else {
      mostrarApp();
    }
  } else {
    iniciarParticulas();
    prepararLogin();
    verificarMicrosoftSSO();
  }
});

// ── MICROSOFT SSO ─────────────────────────────────────────
async function verificarMicrosoftSSO() {
  try {
    const { enabled } = await API.msStatus();
    if (enabled) document.getElementById('ms-login-wrap').style.display = '';
  } catch { /* silencioso — SSO é opcional */ }
}
function loginMicrosoft() {
  window.location.href = '/api/auth/microsoft';
}

// ── PARTÍCULAS ────────────────────────────────────────────
function iniciarParticulas() {
  const c   = document.getElementById('bg-canvas');
  const ctx = c.getContext('2d');
  const resize = () => { c.width = innerWidth; c.height = innerHeight; };
  resize(); addEventListener('resize', resize);

  const pts = Array.from({length: 45}, () => ({
    x: Math.random()*innerWidth, y: Math.random()*innerHeight,
    vx: (Math.random()-.5)*.25, vy: (Math.random()-.5)*.25,
    r:  Math.random()*1.5+.4,
    a:  Math.random()*.35+.08
  }));

  (function loop() {
    ctx.clearRect(0, 0, c.width, c.height);
    pts.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > c.width)  p.vx *= -1;
      if (p.y < 0 || p.y > c.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fillStyle = `rgba(0,170,128,${p.a})`;
      ctx.fill();
    });
    for (let i = 0; i < pts.length; i++) {
      for (let j = i+1; j < pts.length; j++) {
        const dx = pts[i].x-pts[j].x, dy = pts[i].y-pts[j].y;
        const d  = Math.sqrt(dx*dx+dy*dy);
        if (d < 100) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = `rgba(0,31,64,${.05*(1-d/100)})`;
          ctx.lineWidth = .5;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(loop);
  })();
}

// ── PROGRESSO ─────────────────────────────────────────────
function pStart() {
  const b = document.getElementById('progress-bar');
  b.style.transition = 'width .7s ease';
  b.style.width = '40%';
}
function pEnd() {
  const b = document.getElementById('progress-bar');
  b.style.width = '100%';
  setTimeout(() => { b.style.opacity='0'; b.style.width='0'; b.style.transition='none'; setTimeout(()=>b.style.opacity='1',200); }, 400);
}

// ── LOGIN ─────────────────────────────────────────────────
function prepararLogin() {
  const saved = localStorage.getItem('tl_email');
  if (saved) {
    document.getElementById('l-email').value = saved;
    document.getElementById('l-lembrar').checked = true;
    setTimeout(() => document.getElementById('l-senha').focus(), 80);
  } else {
    document.getElementById('l-email').focus();
  }
  document.getElementById('l-senha').addEventListener('keydown', e => {
    if (e.key === 'Enter') fazerLogin();
  });
  document.getElementById('l-email').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('l-senha').focus();
  });
  iniciarParalaxeLogin();
}

// Paralaxe sutil do fundo + leve inclinação do card, seguindo o mouse (desktop only)
function iniciarParalaxeLogin() {
  if (window.matchMedia('(hover: none)').matches) return; // pula em touch/mobile
  const bg   = document.querySelector('#pg-login .login-bg');
  const card = document.querySelector('#pg-login .login-card');
  if (!bg || !card || bg.dataset.paralaxe) return;
  bg.dataset.paralaxe = '1';
  bg.addEventListener('mousemove', e => {
    const { innerWidth: w, innerHeight: h } = window;
    const px = (e.clientX / w - .5), py = (e.clientY / h - .5);
    bg.style.backgroundPosition = `${50 + px * 6}% ${45 + py * 6}%`;
    card.style.transform = `rotateY(${px * 3}deg) rotateX(${-py * 3}deg)`;
  });
  bg.addEventListener('mouseleave', () => { card.style.transform = 'none'; });
}

async function fazerLogin() {
  const email = document.getElementById('l-email').value.trim();
  const senha = document.getElementById('l-senha').value;
  const erroEl = document.getElementById('l-erro');
  const btn    = document.getElementById('l-btn');
  const txt    = document.getElementById('l-txt');
  const spin   = document.getElementById('l-spin');

  if (!email || !senha) {
    erroEl.textContent = 'Preencha e-mail e senha.';
    erroEl.style.display = '';
    return;
  }

  erroEl.style.display = 'none';
  btn.disabled = true;
  txt.style.display = 'none';
  spin.style.display = 'block';

  try {
    const resp = await API.login(email, senha);

    if (document.getElementById('l-lembrar').checked) localStorage.setItem('tl_email', email);
    else localStorage.removeItem('tl_email');

    // Conta com verificação em duas etapas: a senha certa ainda não entra.
    if (resp.etapa === '2fa') { mostrarTela2fa(resp.token_parcial, resp.nome, resp.dias_confianca); return; }

    API.setToken(resp.token);
    API.setUser(resp.usuario);
    S.user = resp.usuario;
    toast('ok', `Bem-vindo, ${resp.usuario.nome}!`);
    mostrarApp();
  } catch (e) {
    erroEl.textContent = '❌ ' + e.message;
    erroEl.style.display = '';
    const card = document.querySelector('.login-card');
    card.style.animation = 'none';
    void card.offsetHeight;
    card.style.animation = 'shake .4s ease';
  } finally {
    btn.disabled = false;
    txt.style.display = '';
    spin.style.display = 'none';
  }
}

function mostrarApp() {
  document.getElementById('pg-login').style.display    = 'none';
  document.getElementById('pg-registro').style.display = 'none';
  document.getElementById('pg-cadastro-motorista').style.display = 'none';
  document.getElementById('pg-app').style.display      = '';
  // Sininho: carrega ao entrar e reconfere de tempos em tempos, para o
  // motorista ver a resposta sem precisar recarregar a página.
  carregarNotificacoes();
  if (!window._timerNotif) window._timerNotif = setInterval(carregarNotificacoes, 60000);
  document.getElementById('fab-wrap').classList.add('visivel');

  const u = S.user;
  if (u) {
    document.getElementById('topbar-nome').textContent = u.nome;
    document.getElementById('avatar').textContent      = u.nome[0].toUpperCase();
  }

  // Esconde elementos por perfil: admin-only some para motorista, e vice-versa
  if (u?.perfil === 'motorista') {
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
    document.getElementById('dash-admin').style.display    = 'none';
    document.getElementById('dash-motorista').style.display = '';
    if (u.status === 'pendente') {
      document.getElementById('banner-pendente').style.display = '';
    }
  } else {
    document.querySelectorAll('.motorista-only').forEach(el => el.style.display = 'none');
    document.getElementById('dash-admin').style.display    = '';
    document.getElementById('dash-motorista').style.display = 'none';
    if (u?.perfil !== 'admin') {
      document.querySelectorAll('.somente-admin').forEach(el => el.style.display = 'none');
    }
    // O operador enxerga as indicações para responder ao motorista que
    // pergunta, mas liberar e pagar é dinheiro — some para ele.
    if (!u?.permissoes?.indicacoes) {
      document.querySelectorAll('.somente-financeiro').forEach(el => el.style.display = 'none');
    }
    aplicarPermissoesNoMenu();
  }

  preencherMeses('mf-mes');
  ir('dashboard');

  // O tutorial abre sozinho no primeiro acesso; depois só pelo menu.
  if (u && u.tutorial_visto === false) setTimeout(() => abrirTutorial(false), 900);
}

// Esconde do menu o que o perfil não pode abrir. É conveniência de tela — quem
// realmente bloqueia é o servidor, que recusa a rota mesmo se alguém digitar
// o endereço na mão.
function aplicarPermissoesNoMenu() {
  const p = S.user?.permissoes || {};
  document.querySelectorAll('.mi[data-recurso]').forEach(item => {
    const recurso = item.getAttribute('data-recurso');
    if (p[recurso] === false) item.style.display = 'none';
  });
}

// Barreira também na navegação: se alguém chamar ir('financeiro') sem permissão
// (link antigo, atalho salvo), avisa em vez de mostrar uma tela vazia.
const RECURSO_DA_SECAO = {
  motoristas: 'motoristas', veiculos: 'veiculos', rotas: 'rotas',
  prospeccao: 'prospeccao', financeiro: 'financeiro',
  'operacoes-admin': 'operacoes', 'tabela-valores': 'tabela_valores',
  feedbacks: 'feedbacks', ocorrencias: 'ocorrencias', 'treinamentos-admin': 'treinamentos',
  'cartoes-admin': 'cartoes', config: 'configuracoes',
};
function podeAbrir(secao) {
  const recurso = RECURSO_DA_SECAO[secao];
  if (!recurso) return true;
  const p = S.user?.permissoes;
  if (!p || S.user?.perfil === 'motorista') return true;
  return p[recurso] !== false;
}

function sair() { abrirModal('m-sair'); }

// ── PERFIL DO USUÁRIO ─────────────────────────────────────
async function abrirPerfil() {
  document.getElementById('pf-senha-atual').value = '';
  document.getElementById('pf-senha-nova').value  = '';
  document.getElementById('pf-erro').style.display = 'none';
  document.getElementById('pf-ok').style.display    = 'none';
  abrirModal('m-perfil');

  const u = S.user || {};
  document.getElementById('perfil-avatar').textContent = (u.nome||'?')[0].toUpperCase();
  document.getElementById('perfil-nome').textContent    = u.nome || '—';
  document.getElementById('perfil-tipo').textContent    = lPerfil(u.perfil);
  document.getElementById('perfil-email').textContent   = u.email || '—';

  try {
    const { usuario } = await API.meuPerfil();
    S.user = { ...S.user, ...usuario };
    document.getElementById('perfil-email').textContent = usuario.email || '—';
    if (usuario.telefone) {
      document.getElementById('perfil-linha-tel').style.display = '';
      document.getElementById('perfil-tel').textContent = usuario.telefone;
    }
    if (usuario.cidade_base) {
      document.getElementById('perfil-linha-cidade').style.display = '';
      document.getElementById('perfil-cidade').textContent = usuario.cidade_base;
    }
    if (usuario.criado_em) {
      document.getElementById('perfil-criado').textContent = fData(usuario.criado_em);
    }
    if (usuario.ultimo_login) {
      document.getElementById('perfil-linha-login').style.display = '';
      document.getElementById('perfil-login').textContent = fDataH(usuario.ultimo_login);
    }
  } catch { /* mantém os dados básicos já mostrados */ }
}

async function salvarNovaSenha() {
  const atual = document.getElementById('pf-senha-atual').value;
  const nova  = document.getElementById('pf-senha-nova').value;
  const erroEl = document.getElementById('pf-erro');
  const okEl   = document.getElementById('pf-ok');
  erroEl.style.display = 'none';
  okEl.style.display   = 'none';

  if (!nova || nova.length < 8) {
    erroEl.textContent = 'Nova senha deve ter no mínimo 8 caracteres.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.trocarSenha({ senha_atual: atual, senha_nova: nova });
    okEl.textContent = '✅ Senha atualizada com sucesso!';
    okEl.style.display = '';
    document.getElementById('pf-senha-atual').value = '';
    document.getElementById('pf-senha-nova').value  = '';
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

function lPerfil(p) {
  return { admin: 'Administrador', operador: 'Operador', motorista: 'Motorista' }[p] || p || '—';
}
function confirmarSair() { API.remToken(); S.user = null; location.reload(); }

// Modal de confirmação genérico — substitui window.confirm() nativo
function confirmarAcao({ titulo = 'Confirmar ação?', texto = '', icone = '❓', textoOk = 'Confirmar', perigo = false, aoConfirmar }) {
  document.getElementById('mc-icone').textContent = icone;
  document.getElementById('mc-titulo').textContent = titulo;
  document.getElementById('mc-texto').textContent = texto;
  const btnOk = document.getElementById('mc-ok');
  btnOk.textContent = textoOk;
  btnOk.className = perigo ? 'btn vermelho' : 'btn primario';
  btnOk.onclick = () => { fechar('m-confirmar'); aoConfirmar(); };
  abrirModal('m-confirmar');
}


function toggleOlho(id) {
  const el = document.getElementById(id);
  el.type  = el.type === 'password' ? 'text' : 'password';
}

// ── REGISTRO ──────────────────────────────────────────────
async function iniciarRegistro(token) {
  document.getElementById('pg-login').style.display    = 'none';
  document.getElementById('pg-registro').style.display = '';
  document.getElementById('reg-token').value = token;
  try {
    const c = await API.convite(token);
    document.getElementById('reg-sub').textContent = `Convite para: ${c.email}`;
    if (c.perfil === 'colaborador') {
      document.getElementById('reg-setor-campo').style.display = '';
      if (c.setor) v('reg-setor').value = c.setor;
    }
  } catch {
    document.getElementById('reg-sub').textContent = 'Convite inválido ou expirado.';
  }
}

async function fazerRegistro() {
  const token = document.getElementById('reg-token').value;
  const nome  = document.getElementById('reg-nome').value.trim();
  const senha = document.getElementById('reg-senha').value;
  const setor = document.getElementById('reg-setor-campo').style.display !== 'none' ? v('reg-setor').value : undefined;
  const erroEl = document.getElementById('reg-erro');
  erroEl.style.display = 'none';
  try {
    const { token: jwt, usuario } = await API.registrar({ token, nome, senha, setor });
    API.setToken(jwt);
    API.setUser(usuario);
    S.user = usuario;
    history.replaceState({}, '', '/');
    mostrarApp();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

// ── CADASTRO DO MOTORISTA PELO LINK ───────────────────────
// Antes o escritório digitava a ficha inteira de cada motorista. Agora manda um
// link e quem preenche é o dono dos dados — que é quem tem o CPF, o telefone e
// a CNH na mão.
async function iniciarCadastroMotorista(token) {
  document.getElementById('pg-login').style.display = 'none';
  document.getElementById('pg-cadastro-motorista').style.display = '';
  document.getElementById('cm-token').value = token;

  // O link de indicação traz o código na URL: já preenche e confere, para o
  // indicado não precisar copiar nada à mão.
  const codigoNaUrl = new URLSearchParams(location.search).get('indicacao');
  if (codigoNaUrl) {
    const campo = document.getElementById('cm-indicacao');
    campo.value = codigoNaUrl.toUpperCase();
    conferirCodigoIndicacao(campo);
  }

  try {
    const c = await API.conviteMotorista(token);
    document.getElementById('cm-sub').textContent = c.operacao_nome
      ? `Cadastro para a operação ${c.operacao_nome}`
      : 'Preencha seus dados para começar';
  } catch (e) {
    document.getElementById('cm-sub').textContent = 'Link inválido ou expirado.';
    const erro = document.getElementById('cm-erro');
    erro.textContent = 'Esse link não vale mais. Peça um novo para o escritório.';
    erro.style.display = '';
    document.getElementById('cm-btn').disabled = true;
  }
}

async function autofillCepCadastroMot() {
  const cep  = (v('cm-cep').value || '').replace(/\D/g, '');
  const dica = document.getElementById('dica-cm-cep');
  if (cep.length !== 8) return;
  dica.textContent = 'Buscando endereço…';
  dica.className = 'dica';
  const data = await buscarCep(cep);
  if (!data) { dica.textContent = 'CEP não encontrado.'; dica.className = 'dica erro'; return; }
  dica.textContent = '';
  if (data.endereco) v('cm-endereco').value = data.endereco;
  const cidade = v('cm-cidade');
  if (!cidade.value && data.cidade) cidade.value = `${data.cidade} - ${data.uf}`;
}

// Confere o código enquanto a pessoa digita e mostra o primeiro nome de quem
// indicou. É o que evita a indicação perdida por um dígito errado — descobrir
// isso depois de aprovado significa discussão sem prova.
let conferindoCodigo = null;
function conferirCodigoIndicacao(input) {
  const dica = document.getElementById('dica-cm-indicacao');
  const codigo = input.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  input.value = codigo;
  clearTimeout(conferindoCodigo);
  if (!codigo) { dica.textContent = ''; dica.className = 'dica'; return; }
  if (codigo.length < 5) { dica.textContent = 'Continue digitando…'; dica.className = 'dica'; return; }

  conferindoCodigo = setTimeout(async () => {
    try {
      const r = await API.validarIndicacao(codigo);
      if (r.valido) {
        dica.textContent = `✅ Indicado por ${r.indicador}`;
        dica.className = 'dica ok';
      } else {
        dica.textContent = '⚠️ Não encontrei esse código. Confira com quem te indicou.';
        dica.className = 'dica erro';
      }
    } catch { dica.textContent = ''; dica.className = 'dica'; }
  }, 450);
}

async function enviarCadastroMotorista() {
  const erro = document.getElementById('cm-erro');
  const btn  = document.getElementById('cm-btn');
  erro.style.display = 'none';

  const corpo = {
    token:       v('cm-token').value,
    nome:        v('cm-nome').value.trim(),
    cpf:         v('cm-cpf').value,
    telefone:    v('cm-tel').value,
    cidade_base: v('cm-cidade').value.trim(),
    email:       v('cm-email').value.trim() || undefined,
    cep:         v('cm-cep').value.trim() || undefined,
    endereco:    v('cm-endereco').value.trim() || undefined,
    cnh:         v('cm-cnh').value.trim() || undefined,
    cnh_categoria: v('cm-cnh-cat').value,
    cnh_validade:  v('cm-cnh-val').value || undefined,
    senha:       v('cm-senha').value,
    codigo_indicacao: v('cm-indicacao').value.trim().toUpperCase() || undefined,
  };

  const faltando = [
    [!corpo.nome, 'seu nome'], [!corpo.cpf, 'o CPF'],
    [!corpo.telefone, 'o telefone'], [!corpo.cidade_base, 'a cidade'],
    [!corpo.senha, 'a senha'],
  ].filter(([f]) => f).map(([, t]) => t);
  if (faltando.length) {
    erro.textContent = 'Falta preencher: ' + faltando.join(', ') + '.';
    erro.style.display = '';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Enviando…';
  try {
    const { token: jwt, usuario } = await API.registrarMotorista(corpo);
    API.setToken(jwt);
    API.setUser(usuario);
    S.user = usuario;
    history.replaceState({}, '', '/');
    toast('ok', `Cadastro concluído, ${usuario.nome.split(' ')[0]}!`);
    mostrarApp();
  } catch (e) {
    erro.textContent = e.message;
    erro.style.display = '';
    btn.disabled = false;
    btn.textContent = 'Concluir meu cadastro';
  }
}

// ── CONVITE DE MOTORISTA (lado do escritório) ─────────────
async function gerarConviteMotorista() {
  const caixa = document.getElementById('cvm-link');
  try {
    const r = await API.convidarMotorista({
      id_operacao: v('cvm-operacao').value || undefined,
      observacao:  v('cvm-obs').value.trim() || undefined,
    });
    S.linkConviteMot = r.link;
    document.getElementById('cvm-res').innerHTML =
      `<strong>Link de cadastro (vale 7 dias, um motorista):</strong><br>${esc(r.link)}`;
    caixa.style.display = '';
    v('cvm-obs').value = '';
    toast('ok', 'Link gerado! Copie e mande para o motorista.');
    carregarConvitesMotorista();
  } catch (e) { toast('erro', e.message); }
}
function copiarConviteMot() { if (S.linkConviteMot) copiarTexto(S.linkConviteMot, 'Link copiado!'); }
function abrirConviteMot()  { if (S.linkConviteMot) window.open(S.linkConviteMot, '_blank', 'noopener'); }

async function carregarConvitesMotorista() {
  const lista = document.getElementById('lista-convites-mot');
  if (!lista) return;
  try {
    const cs = await API.convitesMotorista();
    if (!cs.length) {
      lista.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Nenhum link gerado ainda.</p>';
      return;
    }
    lista.innerHTML = cs.map(c => {
      const estado = c.usado ? `<span class="badge aprovado">✅ Usado</span>`
                   : c.ativo ? `<span class="badge aberto">⏳ Aguardando</span>`
                             : `<span class="badge inativo">⌛ Expirado</span>`;
      return `
        <div class="card">
          <div class="card-h">
            <div>
              <div class="card-nome">${esc(c.observacao || 'Convite de motorista')}</div>
              <div class="card-sub">${c.usado ? '👤 ' + esc(c.motorista_nome || 'motorista cadastrado')
                                              : 'Criado por ' + esc(c.criado_por_nome || '—')}</div>
            </div>
            ${estado}
          </div>
          <div class="card-meta">
            <span class="tag">📅 ${fDataH(c.criado_em)}</span>
            ${c.operacao_nome ? `<span class="tag">🗂️ ${esc(c.operacao_nome)}</span>` : ''}
            ${c.usado ? `<span class="tag">✅ ${fDataH(c.usado_em)}</span>`
                      : `<span class="tag">⌛ vale até ${fDataH(c.expira_em)}</span>`}
            ${!c.usado && c.ativo ? `<span class="tag" style="cursor:pointer;color:var(--verm-txt)" onclick="cancelarConviteMot('${c.id}')">🗑️ Cancelar</span>` : ''}
          </div>
        </div>`;
    }).join('');
  } catch (e) {
    lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

function cancelarConviteMot(id) {
  confirmarAcao({
    titulo: 'Cancelar este link?',
    texto: 'Quem receber o link não vai mais conseguir se cadastrar por ele.',
    icone: '🗑️', textoOk: 'Cancelar link', perigo: true,
    aoConfirmar: async () => {
      try { await API.cancelarConviteMot(id); toast('ok', 'Link cancelado.'); carregarConvitesMotorista(); }
      catch (e) { toast('erro', e.message); }
    }
  });
}

// ── NAVEGAÇÃO ─────────────────────────────────────────────
function ir(secao) {
  fecharMenu();
  if (!podeAbrir(secao)) {
    toast('aviso', 'Seu perfil não tem acesso a esta área.');
    return;
  }
  document.querySelectorAll('.sec').forEach(s => s.classList.remove('ativa'));
  const sec = document.getElementById('s-' + secao);
  if (sec) sec.classList.add('ativa');

  document.querySelectorAll('.mi').forEach(m => {
    m.classList.toggle('ativo', (m.getAttribute('onclick') || '').includes(`'${secao}'`));
  });

  const titulos = {
    dashboard:'Dashboard', motoristas:'Motoristas', veiculos:'Veículos', rotas:'Rotas',
    financeiro:'Financeiro', 'tabela-valores':'Tabela de Valores',
    feedbacks:'Feedbacks', ocorrencias:'Ocorrências', config:'Configurações',
    operacao:'Minha Operação', faq:'Dúvidas', faturamento:'Meu Faturamento',
    'config-mot':'Configurações',
    treinamentos:'Treinamentos', 'politica-valores':'Política de Valores',
    'sobre-empresa':'Sobre a Empresa', 'operacoes-admin':'Operações',
    'cartao-mot':'Cartões', 'cartoes-admin':'Cartões', 'treinamentos-admin':'Treinamentos',
  };
  document.getElementById('topbar-titulo').textContent = titulos[secao] || secao;

  const loaders = {
    dashboard: carregarDash,
    motoristas: () => { carregarMot(1); carregarConvitesMotorista(); carregarOperacoesNoConvite(); },
    veiculos: carregarVei,
    rotas: () => carregarRotas(1),
    financeiro: carregarFechamentos,
    'tabela-valores': carregarVal,
    feedbacks: carregarFb,
    ocorrencias: carregarOcorrencias,
    config:    carregarConfig,
    operacao:  carregarMinhaOperacao,
    faq:       () => {},
    faturamento: carregarMeuFaturamento,
    'config-mot': carregarConfigMot,
    treinamentos: carregarTreinamentos,
    'politica-valores': carregarPoliticaValores,
    'sobre-empresa': carregarSobreEmpresa,
    'operacoes-admin': carregarOperacoesEConteudo,
    'cartao-mot': carregarCartaoMot,
    'cartoes-admin': carregarCartoesAdmin,
    'treinamentos-admin': carregarTreinamentosAdmin,
    indicacoes: carregarIndicacoes,
    'indicacoes-mot': carregarMinhasIndicacoes,
  };
  if (loaders[secao]) loaders[secao]();
}

function toggleMenu() {
  document.getElementById('sidebar').classList.toggle('aberto');
  document.getElementById('overlay').classList.toggle('visivel');
}
function fecharMenu() {
  document.getElementById('sidebar').classList.remove('aberto');
  document.getElementById('overlay').classList.remove('visivel');
}

// ── BOTÃO FLUTUANTE — menu radial de atalhos ──────────────
function toggleFab(forcar) {
  const wrap = document.getElementById('fab-wrap');
  const abrir = forcar !== undefined ? forcar : !wrap.classList.contains('aberto');
  wrap.classList.toggle('aberto', abrir);
}
function acaoFab(callback) {
  toggleFab(false);
  setTimeout(callback, 180); // espera o menu recolher antes de navegar
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleFab(false); });

// ── DASHBOARD ─────────────────────────────────────────────
async function carregarDash() {
  // Motorista vê a grade "Acesso Rápido" (já renderizada no HTML) — não tem
  // permissão para o endpoint de estatísticas administrativas, então nem chamamos.
  if (S.user?.perfil === 'motorista') return;

  pStart();
  try {
    const { stats, motoristas_por_operacao } = await API.dashboard();
    animN('st-last',  stats.motoristas_last      || 0);
    animN('st-first', stats.motoristas_first     || 0);
    animN('st-pend',  stats.motoristas_pendentes || 0);
    animN('st-inat',  stats.motoristas_inativos  || 0);

    dashMotoristas = motoristas_por_operacao || { Last: [], First: [], sem_operacao: [] };
    document.getElementById('tab-cont-last').textContent  = (dashMotoristas.Last  || []).length;
    document.getElementById('tab-cont-first').textContent = (dashMotoristas.First || []).length;

    // A aba "Sem operação" só aparece quando existe alguém sem vínculo — é uma
    // pendência de cadastro que o admin precisa resolver, não uma aba fixa.
    const semOp = dashMotoristas.sem_operacao || [];
    const tabSem = document.getElementById('tab-dash-sem');
    tabSem.style.display = semOp.length ? '' : 'none';
    document.getElementById('tab-cont-sem').textContent = semOp.length;

    renderDashMotoristas();
  } catch (e) { toast('erro', 'Erro no dashboard: ' + e.message); }
  finally { pEnd(); }
}

// ── Motoristas do dashboard (Last / First) ────────────────
let dashMotoristas = { Last: [], First: [], sem_operacao: [] };
let dashOpAtiva    = 'Last';

function tabDashOp(btn, grupo) {
  dashOpAtiva = grupo;
  document.querySelectorAll('#tabs-dash-op .tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  renderDashMotoristas();
}

function filtrarDashMotoristas() { renderDashMotoristas(); }

function renderDashMotoristas() {
  const lista = document.getElementById('lista-dash-mot');
  if (!lista) return;
  const termo = normalizar(v('busca-dash-mot').value);
  let dados = dashMotoristas[dashOpAtiva] || [];
  if (termo) dados = dados.filter(m => casaBusca(m, termo));

  if (!dados.length) {
    lista.innerHTML = termo
      ? vazio('🔍', 'Nenhum motorista com esse nome.')
      : vazio('👤', 'Nenhum motorista nessa operação ainda.');
    return;
  }

  lista.innerHTML = dados.map(m => `
    <div class="card aprovado" onclick="editarMot('${m.id}')" style="cursor:pointer">
      <div class="card-h">
        <div>
          <div class="card-nome">${esc(m.nome)}</div>
          <div class="card-sub">CPF ${fCpf(m.cpf)} · ${esc(fTel(m.telefone) || '–')}</div>
        </div>
        <span class="badge ${m.operacao ? 'aprovado' : 'pendente'}">${esc(m.operacao || 'Sem operação')}</span>
      </div>
      <div class="card-meta">
        ${m.cidade_base ? `<span class="tag">📍 ${esc(m.cidade_base)}</span>` : ''}
        ${m.tipo_motorista === 'esporadico' ? `<span class="tag" style="background:var(--lar-dim);color:var(--laranja-txt)">📅 Esporádico${m.dias_esporadico ? ': '+esc(m.dias_esporadico) : ''}</span>` : ''}
        ${alertaCnh(m.validade_cnh)}
        ${tagsPendencias(m)}
      </div>
    </div>`).join('');
}

function animN(id, alvo) {
  const el = document.getElementById(id);
  let cur = 0;
  const step = Math.max(1, Math.ceil(alvo / 20));
  const t = setInterval(() => { cur = Math.min(cur + step, alvo); el.textContent = cur; if (cur >= alvo) clearInterval(t); }, 40);
}

// ── MOTORISTAS ────────────────────────────────────────────
function tabMot(btn, status) {
  S.filtroMot = status;
  S.filtroGrupoMot = '';
  document.querySelectorAll('#tabs-mot .tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarMot(1);
}

// Usado pelos cards do dashboard — pula direto pra lista já filtrada
function irMotoristasFiltrado(status, grupo) {
  S.filtroMot = status || '';
  S.filtroGrupoMot = grupo || '';
  ir('motoristas');
  document.querySelectorAll('#tabs-mot .tab').forEach(t => t.classList.remove('ativo'));
  const alvo = [...document.querySelectorAll('#tabs-mot .tab')].find(t => t.getAttribute('onclick')?.includes(`'${status}'`));
  (alvo || document.querySelector('#tabs-mot .tab')).classList.add('ativo');
}

async function exportarMotoristasCSV() {
  try { await API.exportarMotoristas(); toast('ok', 'Relação exportada!'); }
  catch (e) { toast('erro', e.message); }
}

async function carregarMot(pag = 1) {
  S.pagMot = pag;
  const lista  = document.getElementById('lista-mot');
  const busca  = document.getElementById('busca-mot').value;
  lista.innerHTML = loading();
  pStart();
  try {
    const p = { page: pag, limit: LIMIT };
    if (S.filtroMot)      p.status = S.filtroMot;
    if (S.filtroGrupoMot) p.grupo  = S.filtroGrupoMot;
    if (busca)            p.busca  = busca;
    const { total, dados } = await API.motoristas(p);
    if (!dados.length) { lista.innerHTML = vazio('👤','Nenhum motorista encontrado.'); renderPag('pag-mot', 0, 0, carregarMot); return; }

    lista.innerHTML = dados.map(m => `
      <div class="card ${m.status}" onclick="editarMot('${m.id}')">
        <div class="card-h">
          <div><div class="card-nome">${esc(m.nome)}</div><div class="card-sub">CPF ${fCpf(m.cpf)} · ${esc(fTel(m.telefone))}</div></div>
          <span class="badge ${m.status}">${lStatus(m.status)}</span>
        </div>
        <div class="card-meta">
          <span class="tag">📍 ${esc(m.cidade_base)}</span>
          ${selosOperacao(m)}
          ${m.placa ? `<span class="tag">🚛 ${esc(m.placa)}</span>` : ''}
          ${m.tipo_motorista === 'esporadico' ? `<span class="tag" style="background:var(--lar-dim);color:var(--laranja-txt)">📅 Esporádico${m.dias_esporadico ? ': '+esc(m.dias_esporadico) : ''}</span>` : ''}
          ${alertaCnh(m.validade_cnh)}
          ${tagsPendencias(m)}
        </div>
        <div class="card-acoes" onclick="event.stopPropagation()">
          <button class="btn ghost sm" onclick="editarMot('${m.id}')">✏️ Editar</button>
          ${m.status !== 'aprovado' ? `<button class="btn sm" style="background:var(--verde-fundo);color:#fff" onclick="aprovMot('${m.id}',event)">✅ Aprovar</button>` : ''}
          ${m.status === 'aprovado' ? `<button class="btn ghost sm" onclick="suspenderMot('${m.id}',event)">🚫 Suspender</button>` : ''}
        </div>
      </div>`).join('');

    renderPag('pag-mot', pag, Math.ceil(total / LIMIT), carregarMot);
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}

function abrirMot() {
  limpar(['mm-id','mm-nome','mm-cpf','mm-tel','mm-email','mm-cidade','mm-cep','mm-endereco','mm-cnh','mm-cnh-val','mm-tox','mm-senha']);
  ['mm-nome','mm-cpf','mm-tel','mm-email','mm-cep','mm-cnh'].forEach(limparDica);
  document.getElementById('mm-cpf').disabled = false;
  document.getElementById('mm-status-campo').style.display = 'none';
  document.getElementById('mm-esp-titulo').style.display = 'none';
  document.getElementById('mm-esp-bloco').style.display = 'none';
  document.getElementById('m-mot-titulo').innerHTML = 'Novo <span>Motorista</span>';
  document.getElementById('mm-erro').style.display = 'none';
  document.getElementById('mm-hub-campo').style.display = 'none';
  const selHub = document.getElementById('mm-hub');
  if (selHub) selHub.value = '';
  preencherSelectOperacoes().then(aoTrocarOperacaoMot);
  abrirModal('m-mot');
}

async function preencherSelectOperacoes() {
  const sel = document.getElementById('mm-operacao');
  if (sel.dataset.preenchido) return;
  try {
    const ops = await API.operacoes();
    // Guarda o tipo no próprio <option>: é ele que decide se o campo de hub
    // aparece — o hub só existe no First.
    ops.forEach(o => sel.insertAdjacentHTML('beforeend',
      `<option value="${o.id}" data-tipo="${esc(o.tipo || 'last')}">${esc(o.nome)}</option>`));
    sel.dataset.preenchido = '1';
  } catch {}
}

// Hubs do First, carregados uma vez e reaproveitados.
async function preencherSelectHubs() {
  const sel = document.getElementById('mm-hub');
  if (!sel || sel.dataset.preenchido) return;
  try {
    if (!S.hubsFirst) S.hubsFirst = await API.hubsFirst();
    sel.innerHTML = '<option value="">— Selecione o hub —</option>' + S.hubsFirst.map(h =>
      `<option value="${h.id}">${esc(h.cod_hub)} · ${esc(h.cidade_hub)}/${esc(h.uf)}</option>`).join('');
    sel.dataset.preenchido = '1';
  } catch {}
}

// O hub só faz sentido no First: no Last o pagamento vem da diária do CD.
function aoTrocarOperacaoMot() {
  const sel = document.getElementById('mm-operacao');
  const tipo = sel.selectedOptions[0]?.dataset.tipo || 'last';
  const campo = document.getElementById('mm-hub-campo');
  if (!campo) return;
  campo.style.display = tipo === 'first' ? '' : 'none';
  if (tipo === 'first') preencherSelectHubs();
  else document.getElementById('mm-hub').value = '';
}

// O mesmo select, na caixa de convite por link.
async function carregarOperacoesNoConvite() {
  const sel = document.getElementById('cvm-operacao');
  if (!sel || sel.dataset.preenchido) return;
  try {
    const ops = await API.operacoes();
    ops.forEach(o => sel.insertAdjacentHTML('beforeend', `<option value="${o.id}">${esc(o.nome)}</option>`));
    sel.dataset.preenchido = '1';
  } catch {}
}

// Um campo que chegou mascarado não pode ser tratado como valor de verdade.
// Fica vazio, mostra a máscara como dica, e só é enviado se alguém digitar.
function aplicarMascaraNoCampo(idCampo, valor, dica) {
  const el = document.getElementById(idCampo);
  if (!el) return;
  const mascarado = String(valor || '').includes('•');
  el.dataset.mascarado = mascarado ? '1' : '';
  if (mascarado) {
    el.value = '';
    el.placeholder = `${valor} — ${dica}`;
    el.title = dica;
  } else {
    el.value = valor || '';
    el.title = '';
  }
}

async function editarMot(id) {
  pStart();
  try {
    await preencherSelectOperacoes();
    const d = await API.motorista(id);
    document.getElementById('m-mot-titulo').innerHTML = 'Editar <span>Motorista</span>';
    document.getElementById('mm-status-campo').style.display = '';
    v('mm-id').value       = d.id;
    v('mm-nome').value     = d.nome || '';
    v('mm-cpf').value      = fCpf(d.cpf);
    v('mm-cpf').disabled   = true;
    v('mm-tel').value      = d.telefone || '';
    S.fichaCompleta = d._completo !== false;
    v('mm-email').value    = d.email || '';
    v('mm-cidade').value   = d.cidade_base || '';
    v('mm-cep').value      = d.cep ? String(d.cep).replace(/(\d{5})(\d{0,3})/, '$1-$2') : '';
    v('mm-endereco').value = d.endereco || '';
    v('mm-status').value   = d.status || 'pendente';
    v('mm-operacao').value = d.id_operacao || '';
    await preencherSelectHubs();
    aoTrocarOperacaoMot();
    if (d.id_hub_first) v('mm-hub').value = d.id_hub_first;
    v('mm-cnh').value      = d.numero_cnh || '';
    v('mm-cat').value      = d.categoria_cnh || 'C';
    v('mm-cnh-val').value  = d.validade_cnh ? d.validade_cnh.split('T')[0] : '';
    v('mm-tox').value      = d.validade_toxicologico ? d.validade_toxicologico.split('T')[0] : '';
    ['mm-nome','mm-cpf','mm-tel','mm-email','mm-cep','mm-cnh'].forEach(limparDica);

    // CPF, telefone e CNH chegam MASCARADOS para quem não tem permissão de ver o
    // número inteiro (colaborador e operador). O bug: a máscara "(16) ••••-5825"
    // era carregada no campo e reenviada no salvar, e o servidor devolvia
    // "Telefone inválido" — travando QUALQUER alteração, mesmo sem ninguém
    // encostar no campo.
    //
    // Agora o campo mascarado fica VAZIO, com a máscara só como dica. Em branco,
    // ele não é enviado e o valor guardado continua intacto; digitando algo, o
    // valor novo substitui. Assim dá para atualizar um telefone sem precisar
    // enxergar o antigo.
    aplicarMascaraNoCampo('mm-tel', d.telefone, 'Deixe em branco para manter o telefone atual');
    aplicarMascaraNoCampo('mm-cnh', d.numero_cnh, 'Deixe em branco para manter a CNH atual');
    document.getElementById('mm-cpf').title = S.fichaCompleta
      ? '' : 'Você não tem permissão para ver o CPF completo.';

    const espTitulo = document.getElementById('mm-esp-titulo');
    const espBloco  = document.getElementById('mm-esp-bloco');
    if (d.tipo_motorista === 'esporadico') {
      espTitulo.style.display = '';
      espBloco.style.display = '';
      document.getElementById('mm-esp-dias').textContent = d.dias_esporadico || '—';
      document.getElementById('mm-esp-obs-mot').textContent = d.obs_esporadico ? 'Observação do motorista: ' + d.obs_esporadico : '';
      v('mm-esp-resposta').value = d.obs_admin_esporadico || '';
    } else {
      espTitulo.style.display = 'none';
      espBloco.style.display = 'none';
    }

    document.getElementById('mm-erro').style.display = 'none';
    abrirModal('m-mot');
  } catch (e) { toast('erro', e.message); }
  finally { pEnd(); }
}

async function salvarMot() {
  const id     = v('mm-id').value;
  const erroEl = document.getElementById('mm-erro');
  erroEl.style.display = 'none';

  // Confere no navegador antes de mandar: erro apontado no campo é bem melhor
  // que uma mensagem genérica depois do envio. O servidor revalida tudo.
  const paraChecar = [['mm-nome','nome'], ['mm-tel','telefone'], ['mm-email','email'],
                      ['mm-cep','cep'], ['mm-cnh','cnh']];
  if (!id) paraChecar.push(['mm-cpf','cpf']);
  for (const [campo, tipo] of paraChecar) {
    const el = document.getElementById(campo);
    if (el && el.value.trim() && !validarCampo(el, tipo)) {
      erroEl.textContent = VALIDADORES[tipo].erro;
      erroEl.style.display = '';
      el.focus();
      return;
    }
  }

  const telDigitado = v('mm-tel').value.trim();
  const telMascarado = document.getElementById('mm-tel').dataset.mascarado === '1';
  const body = {
    nome:        v('mm-nome').value.trim(),
    // Mascarado e em branco = "não mexi nisso": não vai no corpo, e o telefone
    // guardado fica como está.
    ...(telMascarado && !telDigitado ? {} : { telefone: telDigitado }),
    email:       v('mm-email').value.trim() || undefined,
    cidade_base: v('mm-cidade').value.trim(),
    cep:         v('mm-cep').value.replace(/\D/g, '') || undefined,
    endereco:    v('mm-endereco').value.trim() || undefined,
  };
  if (id) {
    body.status = v('mm-status').value;
  } else {
    body.cpf = v('mm-cpf').value.trim();
  }
  body.id_operacao = v('mm-operacao').value || null;
  // Hub só vai junto quando a operação é First — mandar hub num motorista do
  // Last só sujaria o cadastro.
  const ehFirst = document.getElementById('mm-operacao').selectedOptions[0]?.dataset.tipo === 'first';
  body.id_hub_first = ehFirst ? (v('mm-hub').value || null) : null;
  if (document.getElementById('mm-esp-bloco').style.display !== 'none') {
    body.obs_admin_esporadico = v('mm-esp-resposta').value.trim() || undefined;
  }

  const senha = v('mm-senha').value;
  if (senha && senha.length < 8) {
    erroEl.textContent = 'Senha mínimo 8 caracteres.';
    erroEl.style.display = '';
    return;
  }

  try {
    let mot;
    if (id) mot = await API.atualizarMot(id, body);
    else    mot = await API.criarMot(body);

    const motId = mot.id || id;

    // Documentos: só grava se a CNH foi de fato digitada. Antes o erro daqui era
    // engolido com .catch(() => {}) — a tela dizia "Motorista atualizado!" e a
    // CNH simplesmente não era salva, sem ninguém ficar sabendo.
    const cnh    = v('mm-cnh').value.trim();
    const cnhVal = v('mm-cnh-val').value;
    let avisoDoc = '';
    if (cnh && cnhVal) {
      try {
        await API.docsMot(motId, {
          numero_cnh:            cnh,
          categoria_cnh:         v('mm-cat').value,
          validade_cnh:          cnhVal,
          validade_toxicologico: v('mm-tox').value || undefined,
        });
      } catch (e) {
        avisoDoc = 'Cadastro salvo, mas a CNH não: ' + e.message;
      }
    } else if (cnh && !cnhVal) {
      avisoDoc = 'Cadastro salvo, mas a CNH não: informe também a validade.';
    }

    if (senha) {
      try { await API.senhaMot(motId, { senha }); }
      catch (e) { avisoDoc = (avisoDoc ? avisoDoc + ' ' : '') + 'A senha não foi alterada: ' + e.message; }
    }

    fecharModal('m-mot');
    if (avisoDoc) toast('aviso', avisoDoc);
    else toast('ok', id ? 'Motorista atualizado!' : 'Motorista cadastrado!');
    carregarMot(S.pagMot);
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

async function aprovMot(id, e) { e.stopPropagation(); await API.atualizarMot(id, { status: 'aprovado' }); toast('ok','Aprovado!'); carregarMot(S.pagMot); }
async function suspenderMot(id, e) { e.stopPropagation(); await API.atualizarMot(id, { status: 'suspenso' }); toast('aviso','Suspenso.'); carregarMot(S.pagMot); }

// ── VEÍCULOS ──────────────────────────────────────────────
async function carregarVei() {
  const lista = document.getElementById('lista-vei');
  const busca = document.getElementById('busca-vei').value.toLowerCase();
  lista.innerHTML = loading();
  pStart();
  try {
    let vs = await API.veiculos();
    if (busca) vs = vs.filter(v => v.placa.toLowerCase().includes(busca) || v.modelo.toLowerCase().includes(busca));
    if (!vs.length) { lista.innerHTML = vazio('🚛','Nenhum veículo.'); return; }
    lista.innerHTML = vs.map(v => `
      <div class="card">
        <div class="card-h">
          <div><div class="card-nome">🚛 ${esc(v.placa)} – ${esc(v.modelo)}</div><div class="card-sub">👤 ${esc(v.motorista_nome||'–')}</div></div>
          ${v.ano ? `<span class="tag">${v.ano}</span>` : ''}
        </div>
        <div class="card-meta"><span class="tag">${lVei(v.tipo_veiculo)}</span></div>
      </div>`).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}

async function abrirVei() {
  const sel = v('mv-mot');
  sel.innerHTML = '<option>Carregando…</option>';
  abrirModal('m-vei');
  try {
    const { dados } = await API.motoristas({ status: 'aprovado', limit: 500 });
    sel.innerHTML = dados.map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join('');
  } catch { sel.innerHTML = '<option>Erro ao carregar</option>'; }
}

async function salvarVei() {
  const erroEl = document.getElementById('mv-erro');
  erroEl.style.display = 'none';
  try {
    await API.criarVei({
      id_motorista:    v('mv-mot').value,
      placa:           v('mv-placa').value.toUpperCase(),
      modelo:          v('mv-modelo').value.trim(),
      ano:             v('mv-ano').value || undefined,
      tipo_veiculo:    v('mv-tipo').value,
    });
    fecharModal('m-vei');
    toast('ok','Veículo cadastrado!');
    carregarVei();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── ROTAS ─────────────────────────────────────────────────
function tabRota(btn, status) {
  S.filtroRota = status;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarRotas(1);
}

async function carregarRotas(pag = 1) {
  S.pagRota = pag;
  const lista = document.getElementById('lista-rotas');
  lista.innerHTML = loading();
  pStart();
  try {
    const p = { page: pag, limit: LIMIT };
    if (S.filtroRota) p.status = S.filtroRota;
    const { total, dados } = await API.rotas(p);
    if (!dados.length) { lista.innerHTML = vazio('🗺️','Nenhuma rota.'); renderPag('pag-rotas',0,0,carregarRotas); return; }

    lista.innerHTML = dados.map(r => `
      <div class="card ${r.status}">
        <div class="card-h">
          <div><div class="card-nome">📍 ${esc(r.origem)} → ${esc(r.destino)}</div><div class="card-sub">👤 ${esc(r.motorista_nome||'–')}</div></div>
          <span class="badge ${r.status}">${lStatus(r.status)}</span>
        </div>
        <div class="card-meta">
          <span class="tag">📅 ${fData(r.data_viagem)}</span>
          <span class="tag lima">💰 ${moeda(r.valor_frete)}</span>
          ${r.veiculo_placa ? `<span class="tag">🚛 ${esc(r.veiculo_placa)}</span>` : ''}
          ${r.distancia_km  ? `<span class="tag">📏 ${r.distancia_km}km</span>` : ''}
        </div>
        ${acoesRota(r)}
      </div>`).join('');

    renderPag('pag-rotas', pag, Math.ceil(total / LIMIT), carregarRotas);
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}

function acoesRota(r) {
  if (!['admin','operador'].includes(S.user?.perfil)) return '';
  if (r.status === 'agendada')    return `<div class="card-acoes"><button class="btn primario sm" onclick="mudarRota('${r.id}','em_transito')">▶ Iniciar</button><button class="btn sm vermelho" onclick="mudarRota('${r.id}','cancelada')">✕ Cancelar</button></div>`;
  if (r.status === 'em_transito') return `<div class="card-acoes"><button class="btn sm" style="background:var(--verde-fundo);color:#fff" onclick="mudarRota('${r.id}','entregue')">✅ Confirmar Entrega</button></div>`;
  return '';
}

async function mudarRota(id, status) {
  try { await API.statusRota(id, status); toast('ok', lStatus(status)); carregarRotas(S.pagRota); }
  catch (e) { toast('erro', e.message); }
}

async function abrirRota() {
  const sel = v('mr-mot');
  sel.innerHTML = '<option>Carregando…</option>';
  v('mr-data').value = new Date().toISOString().split('T')[0];
  document.getElementById('rep-erro').style.display = 'none';
  abrirModal('m-rota');
  try {
    const { dados } = await API.motoristas({ status: 'aprovado', limit: 500 });
    sel.innerHTML = '<option value="">Selecione</option>' + dados.map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join('');
  } catch { sel.innerHTML = '<option>Erro</option>'; }
}

async function carregarVeicDoMot() {
  const id  = v('mr-mot').value;
  const sel = v('mr-vei');
  sel.innerHTML = '<option value="">Sem veículo</option>';
  if (!id) return;
  try {
    const vs = await API.veiculos({ id_motorista: id });
    vs.forEach(v2 => sel.insertAdjacentHTML('beforeend', `<option value="${v2.id}">${esc(v2.placa)} – ${esc(v2.modelo)}</option>`));
  } catch {}
}

async function salvarRota() {
  const erroEl = document.getElementById('rep-erro');
  erroEl.style.display = 'none';
  try {
    await API.criarRota({
      id_motorista: v('mr-mot').value,
      id_veiculo:   v('mr-vei').value || undefined,
      data_viagem:  v('mr-data').value,
      origem:       v('mr-orig').value.trim(),
      destino:      v('mr-dest').value.trim(),
      regiao:       v('mr-reg').value.trim() || undefined,
      distancia_km: v('mr-km').value || undefined,
      valor_frete:  v('mr-frete').value,
      observacoes:  v('mr-obs').value.trim() || undefined,
    });
    fecharModal('m-rota');
    toast('ok','Rota criada!');
    carregarRotas(1);
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── FINANCEIRO ────────────────────────────────────────────

function preencherMeses(id = 'fin-mes') {
  const sel = document.getElementById(id);
  if (!sel) return;
  sel.innerHTML = '<option value="">Todo período</option>';
  const hoje = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const val = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    const lbl = d.toLocaleString('pt-BR',{month:'long',year:'numeric'});
    sel.insertAdjacentHTML('beforeend', `<option value="${val}">${lbl.charAt(0).toUpperCase()+lbl.slice(1)}</option>`);
  }
}



// ── FECHAMENTOS (admin — revisão dos envios dos motoristas) ──
async function tabFech(btn, status) {
  S.filtroFech = status;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarFechamentos();
}

// Como o motorista pediu para receber. Vem do que ele marcou em cada rota; se
// misturou os dois tipos no mesmo fechamento, os dois aparecem.
// Como o motorista prefere receber — vem do cadastro dele. O "tipo de
// solicitação" por rota deixou de existir junto com a calculadora: quem monta
// o fechamento agora é o financeiro.
function tagPreferenciaPgto(f) {
  return f.preferencia_pagamento
    ? `<span class="tag">💳 ${f.preferencia_pagamento === 'semanal' ? 'Semanal' : 'Quinzenal'}</span>`
    : '';
}

// Período a que o valor se refere — é o que o financeiro precisa para saber de
// quais dias é aquele dinheiro.
function tagPeriodo(f) {
  if (f.periodo_inicio && f.periodo_fim) {
    return `<span class="tag">🗓️ ${fData(f.periodo_inicio)} a ${fData(f.periodo_fim)}</span>`;
  }
  if (f.primeira_viagem && f.ultima_viagem) {
    return `<span class="tag lar">🗓️ ${fData(f.primeira_viagem)} a ${fData(f.ultima_viagem)} (pelas rotas)</span>`;
  }
  return '<span class="tag lar">🗓️ Período não informado</span>';
}

let fechamentosCache = [];
async function carregarFechamentos() {
  const lista = document.getElementById('lista-fech');
  lista.innerHTML = loading();
  pStart();
  try {
    const p = {};
    if (S.filtroFech) p.status = S.filtroFech;
    // A aba de operação filtra no servidor: Last e First não se misturam.
    if (S.operacaoFin) p.operacao = S.operacaoFin;
    fechamentosCache = await API.fechamentos(p);
    renderFechamentos(fechamentosCache);
    carregarDescontosAdmin();
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}

function filtrarFechamentos() {
  const termo = normalizar(v('busca-fech').value);
  renderFechamentos(termo
    ? fechamentosCache.filter(f => normalizar(f.motorista_nome).includes(termo))
    : fechamentosCache);
}

function renderFechamentos(registros) {
  const lista = document.getElementById('lista-fech');
  if (!lista) return;
  if (!registros.length) { lista.innerHTML = vazio('🧾', 'Nenhum fechamento.'); return; }
  lista.innerHTML = registros.map(f => `
    <div class="card ${f.status}" onclick="abrirEdicaoFaturamento('${jsStr(f.id)}')" style="cursor:pointer">
      <div class="card-h">
        <div>
          <div class="card-nome">👤 ${esc(f.motorista_nome)}</div>
          <div class="card-sub">CPF ${fCpf(f.motorista_cpf)} · ${esc(f.quinzena || f.mes_ref)} · ${f.total_itens} ${f.operacao_tipo === 'first' ? 'coleta(s)' : 'rota(s)'}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:17px;font-weight:800;color:var(--verde-txt)">${moeda(f.valor_total)}</div>
          <span class="badge ${f.status}">${lFechStatusCurto(f.status)}</span>
        </div>
      </div>
      <div class="card-meta">
        ${selosOperacao({ operacao: f.operacao_nome, operacao_tipo: f.operacao_tipo,
                          cod_hub: f.cod_hub, hub_cidade: f.hub_cidade, hub_uf: f.hub_uf })}
        ${tagPeriodo(f)}
        ${tagPreferenciaPgto(f)}
        ${f.ajustes_abertos > 0 ? `<span class="tag verm">⚖️ ${f.ajustes_abertos} ajuste(s) para responder</span>` : ''}
        ${f.status === 'enviado' ? '<span class="tag lar">⏳ Com o motorista</span>' : ''}
        ${f.criado_por_nome ? `<span class="tag">👤 ${esc(f.criado_por_nome)}</span>` : ''}
      </div>
    </div>`).join('');
}


// ── ESPELHOS DE PAGAMENTO (admin envia PDF) ────────────────
let espelhoPdfAtual = null;

async function prepararEspelhoPdf(input) {
  const r = await receberArquivo(input, { rotulo: 'Espelho',
    idNome: 'esp-arquivo-nome', idDrop: 'drop-esp-arquivo' });
  espelhoPdfAtual = r ? r.dados : null;
}

async function abrirEnvioEspelho() {
  document.getElementById('esp-erro').style.display = 'none';
  v('esp-titulo').value = '';
  v('esp-arquivo').value = '';
  document.getElementById('esp-arquivo-nome').textContent = '';
  espelhoPdfAtual = null;
  const sel = document.getElementById('esp-mot');
  if (!sel.dataset.preenchido) {
    try {
      const { dados } = await API.motoristas({ limit: 500 });
      sel.innerHTML = dados.map(m => `<option value="${m.id}">${esc(m.nome)} — ${fCpf(m.cpf)}</option>`).join('');
      sel.dataset.preenchido = '1';
    } catch (e) { toast('erro', e.message); }
  }
  abrirModal('m-espelho');
}

async function enviarEspelhoAdmin() {
  const erroEl = document.getElementById('esp-erro');
  erroEl.style.display = 'none';
  const id_motorista = v('esp-mot').value;
  const titulo = v('esp-titulo').value.trim();
  if (!id_motorista || !titulo || !espelhoPdfAtual) {
    erroEl.textContent = 'Selecione o motorista, o título e o arquivo PDF.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.enviarEspelho({ id_motorista, titulo, arquivo_pdf: espelhoPdfAtual });
    fechar('m-espelho');
    toast('ok', 'Espelho enviado!');
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── OPERAÇÕES (admin — gerenciar Last/First/XD e seus CDs) ────
let operacoesCache = [];

async function carregarOperacoesAdmin() {
  const lista = document.getElementById('lista-operacoes-admin');
  lista.innerHTML = loading();
  pStart();
  try {
    operacoesCache = await API.operacoes();
    renderGruposOperacao();
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}

function agruparOperacoes() {
  const grupos = {};
  operacoesCache.forEach(op => {
    const [grupo, ...resto] = op.nome.split(' - ');
    (grupos[grupo] ||= []).push({ ...op, subnome: resto.join(' - ') || null });
  });
  return grupos;
}

// Passo 1: escolher a operação (First / Last / XD)
function renderGruposOperacao() {
  const lista = document.getElementById('lista-operacoes-admin');
  const grupos = agruparOperacoes();
  const icones = { Last: '🚚', First: '🥇', XD: '🔀' };
  lista.innerHTML = `
    <div class="acesso-rapido">
      ${Object.keys(grupos).sort().map(grupo => {
        const itens = grupos[grupo];
        const first = itens.some(o => (o.tipo || 'last') === 'first');
        const sub = first
          ? `${itens[0].total_hubs || 0} hubs · frete por KM`
          : `${itens.length} região(ões) · diária por perfil`;
        return `
        <div class="nav-card" onclick="abrirGrupoOperacao('${jsStr(grupo)}')">
          <div class="nav-card-ic nc-verde">${icones[grupo] || '🗂️'}</div>
          <div class="nav-card-txt"><div class="nav-card-titulo">${esc(grupo)}</div><div class="nav-card-sub">${esc(sub)}</div></div>
          <div class="nav-card-chev">›</div>
        </div>`; }).join('')}
    </div>`;
}

// Passo 2: dentro do grupo escolhido, mostra as regiões atendidas
async function abrirGrupoOperacao(grupo) {
  const grupos = agruparOperacoes();
  const itens = grupos[grupo] || [];

  // O First é uma operação só, mas atende 48 regiões — a divisão dele é por
  // HUB, não por CD. Ir direto para o modal de edição escondia justamente a
  // malha inteira: quem abria "First" não via nenhuma região.
  if (itens.some(o => (o.tipo || 'last') === 'first')) {
    return renderHubsFirst(itens[0]);
  }

  // Só uma operação nesse grupo (ex: XD) → vai direto pra edição
  if (itens.length === 1) { abrirOperacaoAdmin(itens[0].id); return; }

  const lista = document.getElementById('lista-operacoes-admin');
  lista.innerHTML = `
    <button class="btn ghost sm" style="margin-bottom:14px" onclick="renderGruposOperacao()">‹ Voltar</button>
    <div class="bloco-titulo" style="margin-bottom:10px">${esc(grupo)} — regiões atendidas</div>
    <div class="acesso-rapido">
      ${itens.map(op => `
        <div class="nav-card" onclick="abrirOperacaoAdmin('${op.id}')">
          <div class="nav-card-ic nc-verde">📍</div>
          <div class="nav-card-txt"><div class="nav-card-titulo">${esc(op.subnome || op.nome)}</div><div class="nav-card-sub">${(op.tipo||'last')==='first' ? 'frete por KM' : `${op.valores.length} valor(es)`}${op.ativo?'':' · inativa'}</div></div>
          <div class="nav-card-chev">›</div>
        </div>`).join('')}
    </div>`;
}

// ── A malha do First: as 48 regiões atendidas ──────────────
// O Last se divide por CD e cada CD é uma operação. O First é uma operação só
// que cobre 48 hubs, então a lista de regiões dele mora aqui, agrupada por
// estado — que é o que decide qual tabela de frete vale (Minas tem a dela).
function agruparHubsPorUf(hubs) {
  const porUf = {};
  hubs.forEach(h => (porUf[h.uf] ||= []).push(h));
  return porUf;
}

async function renderHubsFirst(op) {
  const lista = document.getElementById('lista-operacoes-admin');
  lista.innerHTML = loading();
  try {
    if (!S.hubsFirst) S.hubsFirst = await API.hubsFirst();
    const hubs  = S.hubsFirst;
    const porUf = agruparHubsPorUf(hubs);
    const ufs   = Object.keys(porUf).sort((a, b) => (a === 'GERAL') - (b === 'GERAL') || a.localeCompare(b));
    const comMotorista = hubs.reduce((s, h) => s + (h.motoristas || 0), 0);

    lista.innerHTML = `
      <button class="btn ghost sm" style="margin-bottom:14px" onclick="renderGruposOperacao()">‹ Voltar</button>

      <div class="bloco" style="border-left:3px solid var(--brand-green)">
        <div class="bloco-titulo">🥇 First — ${hubs.length} regiões atendidas</div>
        <div class="op-base">
          <div class="op-base-item"><div class="op-base-r">Regiões</div><div class="op-base-v">${hubs.length} hubs em ${ufs.length} estados</div></div>
          <div class="op-base-item"><div class="op-base-r">Motoristas vinculados</div><div class="op-base-v">${comMotorista}</div></div>
          <div class="op-base-item"><div class="op-base-r">Pagamento</div><div class="op-base-v">Frete por faixa de KM</div></div>
          <div class="op-base-item"><div class="op-base-r">Tabelas</div><div class="op-base-v">MG e demais regiões</div></div>
        </div>
        <div class="card-acoes" style="margin-top:12px">
          <button class="btn primario sm" onclick="abrirOperacaoAdmin('${op.id}')">✏️ Editar a operação</button>
          <button class="btn ghost sm" onclick="abrirTabelaFrete('geral')">📊 Tabela · demais regiões</button>
          <button class="btn ghost sm" onclick="abrirTabelaFrete('mg')">📊 Tabela · Minas Gerais</button>
        </div>
      </div>

      <div class="filtros" style="margin-bottom:10px">
        <input type="text" id="busca-hub" class="busca" placeholder="🔍 Buscar região, cidade, código ou estado (ex: SMG1, Contagem, MG)…"
               oninput="filtrarHubsFirst()">
      </div>
      <div id="lista-hubs">
        ${ufs.map(uf => `
          <div class="hub-uf" data-uf="${esc(uf)}">
            <div class="hub-uf-h">
              <span class="hub-uf-sigla">${uf === 'GERAL' ? '🌐' : esc(uf)}</span>
              <span class="hub-uf-cont">${porUf[uf].length} região(ões)</span>
              <span class="tag ${uf === 'MG' ? 'op-first' : ''}">${uf === 'MG' ? '📊 tabela de Minas' : '📊 tabela geral'}</span>
            </div>
            <div class="hub-grade">
              ${porUf[uf].map(h => `
                <div class="hub-card" data-busca="${esc((h.cod_hub + ' ' + h.cidade_hub + ' ' + h.uf).toLowerCase())}"
                     onclick="verMotoristasDoHub('${jsStr(h.cod_hub)}')">
                  <div class="hub-cod">${esc(h.cod_hub)}</div>
                  <div class="hub-cidade">${esc(h.cidade_hub)}</div>
                  <div class="hub-mot">${h.motoristas ? `👤 ${h.motoristas} motorista(s)` : 'sem motorista ainda'}</div>
                </div>`).join('')}
            </div>
          </div>`).join('')}
      </div>
      <p id="hub-vazio" style="display:none;font-size:13px;color:var(--txt-sec);padding:14px;text-align:center">
        Nenhuma região com esse nome.
      </p>`;
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
}

function filtrarHubsFirst() {
  const termo = (document.getElementById('busca-hub')?.value || '').trim().toLowerCase();
  let visiveis = 0;
  document.querySelectorAll('#lista-hubs .hub-uf').forEach(bloco => {
    let n = 0;
    bloco.querySelectorAll('.hub-card').forEach(c => {
      const bate = !termo || c.dataset.busca.includes(termo);
      c.style.display = bate ? '' : 'none';
      if (bate) n++;
    });
    bloco.style.display = n ? '' : 'none';
    visiveis += n;
  });
  const vazio = document.getElementById('hub-vazio');
  if (vazio) vazio.style.display = visiveis ? 'none' : '';
}

// Clicar numa região leva para os motoristas que saem dela — é a pergunta que
// se faz olhando a malha ("quem eu tenho em Uberlândia?").
function verMotoristasDoHub(codHub) {
  ir('motoristas');
  setTimeout(() => {
    const busca = document.getElementById('busca-mot');
    if (busca) { busca.value = codHub; busca.dispatchEvent(new Event('input')); }
  }, 300);
}

function abrirOperacaoAdmin(id) {
  const op = operacoesCache.find(o => o.id === id);
  if (!op) return;
  v('opa-id').value = op.id;
  document.getElementById('opa-titulo').textContent = op.nome;
  v('opa-local').value = op.local || '';
  v('opa-manha').value = op.horario_manha || '';
  v('opa-tarde').value = op.horario_tarde || '';
  v('opa-sla').value = op.sla_minimo || '';
  v('opa-regras').value = op.regras || '';
  document.getElementById('opa-erro').style.display = 'none';
  renderValoresOpAdmin(op.valores, op);
  abrirModal('m-op-admin');
}

function renderValoresOpAdmin(valores, op) {
  const el = document.getElementById('opa-valores');
  const bloco = document.getElementById('opa-bloco-valores');
  const blocoFrete = document.getElementById('opa-bloco-frete');

  // O First não tem diária por perfil: quem paga é a tabela de frete. Deixar
  // o editor de diárias aberto aqui foi o que fez a operação virar um Last
  // disfarçado — o admin preenchia valor que ninguém usava no cálculo.
  const ehFirst = (op?.tipo || 'last') === 'first';
  if (bloco)      bloco.style.display      = ehFirst ? 'none' : '';
  if (blocoFrete) blocoFrete.style.display = ehFirst ? '' : 'none';
  if (ehFirst) { el.innerHTML = ''; return; }

  el.innerHTML = (valores || []).map(vl => `
    <div class="card" style="margin-bottom:8px" data-valor-id="${vl.id}">
      <div style="display:grid;grid-template-columns:1.4fr 1fr 1fr 32px;gap:6px;align-items:center">
        <input type="text" value="${esc(vl.perfil_veiculo)}" class="opv-perfil" placeholder="Perfil do veículo" style="min-width:0;width:100%">
        <input type="number" step="0.01" value="${vl.valor_fixo_mensal||''}" class="opv-fixo" placeholder="Fixo mensal" style="min-width:0;width:100%">
        <input type="number" step="0.01" value="${vl.valor_diaria}" class="opv-diaria" placeholder="Diária" style="min-width:0;width:100%">
        <button class="btn ghost sm" style="padding:6px;min-width:0" onclick="this.closest('[data-valor-id]').remove()">🗑️</button>
      </div>
    </div>`).join('') || '<p style="font-size:13px;color:var(--txt-sec)">Nenhum valor cadastrado.</p>';
}

function addLinhaValorOpAdmin() {
  const el = document.getElementById('opa-valores');
  const div = document.createElement('div');
  div.className = 'card';
  div.style.marginBottom = '8px';
  div.innerHTML = `
    <div style="display:grid;grid-template-columns:1.4fr 1fr 1fr 32px;gap:6px;align-items:center">
      <input type="text" class="opv-perfil" placeholder="Perfil do veículo" style="min-width:0;width:100%">
      <input type="number" step="0.01" class="opv-fixo" placeholder="Fixo mensal" style="min-width:0;width:100%">
      <input type="number" step="0.01" class="opv-diaria" placeholder="Diária" style="min-width:0;width:100%">
      <button class="btn ghost sm" style="padding:6px;min-width:0" onclick="this.closest('div.card').remove()">🗑️</button>
    </div>`;
  el.appendChild(div);
}

async function salvarOperacaoAdmin() {
  const erroEl = document.getElementById('opa-erro');
  erroEl.style.display = 'none';
  const id = v('opa-id').value;
  try {
    await API.atualizarOperacao(id, {
      local: v('opa-local').value.trim() || null,
      horario_manha: v('opa-manha').value.trim() || null,
      horario_tarde: v('opa-tarde').value.trim() || null,
      sla_minimo: v('opa-sla').value.trim() || null,
      regras: v('opa-regras').value.trim() || null,
    });

    // Valores: linhas existentes (têm data-valor-id) → atualiza; linhas novas → cria
    const linhas = document.querySelectorAll('#opa-valores > div.card');
    for (const linha of linhas) {
      const perfil = linha.querySelector('.opv-perfil').value.trim();
      const diaria = parseFloat(linha.querySelector('.opv-diaria').value);
      const fixo   = linha.querySelector('.opv-fixo').value;
      if (!perfil || isNaN(diaria)) continue;
      const valorId = linha.dataset.valorId;
      if (valorId) {
        await API.atualizarValorOp(valorId, { perfil_veiculo: perfil, valor_diaria: diaria, valor_fixo_mensal: fixo || null });
      } else {
        await API.criarValorOp(id, { perfil_veiculo: perfil, valor_diaria: diaria, valor_fixo_mensal: fixo || null });
      }
    }

    fechar('m-op-admin');
    toast('ok', 'Operação atualizada!');
    const nomeAtual = operacoesCache.find(o => o.id === id)?.nome || '';
    const grupoAtual = nomeAtual.split(' - ')[0];
    operacoesCache = await API.operacoes();
    grupoAtual && agruparOperacoes()[grupoAtual]?.length > 1 ? abrirGrupoOperacao(grupoAtual) : renderGruposOperacao();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── CONTEÚDO PARA MOTORISTAS (admin edita) ─────────────────
let conteudoChaveAtual = 'treinamentos';

function tabConteudo(btn, chave) {
  conteudoChaveAtual = chave;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarConteudoAdmin();
}

async function carregarConteudoAdmin() {
  const ta = document.getElementById('conteudo-texto');
  ta.value = '...';
  document.getElementById('conteudo-ok').style.display = 'none';
  document.getElementById('conteudo-erro').style.display = 'none';
  try {
    const { valor } = await API.conteudo(conteudoChaveAtual);
    ta.value = valor || '';
  } catch (e) {
    ta.value = '';
    toast('erro', e.message);
  }
}

async function salvarConteudo() {
  const erroEl = document.getElementById('conteudo-erro');
  const okEl   = document.getElementById('conteudo-ok');
  erroEl.style.display = 'none';
  okEl.style.display = 'none';
  try {
    await API.salvarConteudo(conteudoChaveAtual, { valor: v('conteudo-texto').value });
    okEl.textContent = '✅ Conteúdo salvo!';
    okEl.style.display = '';
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

async function carregarOperacoesEConteudo() {
  await carregarOperacoesAdmin();
  await carregarConteudoAdmin();
}

// ── TABELA DE VALORES ─────────────────────────────────────
// Abre a edição de uma operação a partir de outra tela (garante que os dados estejam carregados)
async function editarOperacaoDireto(id) {
  if (!operacoesCache.length) operacoesCache = await API.operacoes();
  ir('operacoes-admin');
  abrirOperacaoAdmin(id);
}

let operacoesTabelaCache = null;
async function carregarVal() {
  const lista = document.getElementById('lista-val');
  const busca = (document.getElementById('busca-val').value || '').trim().toLowerCase();
  lista.innerHTML = loading();
  pStart();
  try {
    if (!operacoesTabelaCache) operacoesTabelaCache = await API.operacoes();
    const encontradas = busca
      ? operacoesTabelaCache.filter(op => op.nome.toLowerCase().includes(busca))
      : operacoesTabelaCache;

    if (!encontradas.length) { lista.innerHTML = vazio('📋','Nenhuma operação encontrada com esse nome.'); return; }

    lista.innerHTML = encontradas.map(op =>
      (op.tipo || 'last') === 'first' ? cardValoresFirst(op) : cardValoresLast(op)
    ).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}

// Last: cada CD tem sua tabela de fixo mensal + diária por perfil de veículo.
function cardValoresLast(op) {
  const linhas = (op.valores || []).map(vl => `
    <tr style="border-bottom:1px solid var(--border)">
      <td style="padding:8px 10px">🚐 ${esc(vl.perfil_veiculo)}</td>
      <td style="padding:8px 10px;text-align:right;color:var(--verde-txt);font-weight:700">${vl.valor_fixo_mensal ? moeda(vl.valor_fixo_mensal) : '–'}</td>
      <td style="padding:8px 10px;text-align:right">${moeda(vl.valor_diaria)}</td>
    </tr>`).join('');
  return `
    <div class="card">
      <div class="card-h">
        <div><div class="card-nome">📍 ${esc(op.nome)}</div><div class="card-sub">${esc(op.local || 'Local não definido')}</div></div>
        <span class="tag" style="cursor:pointer" onclick="editarOperacaoDireto('${op.id}')">✏️ Editar</span>
      </div>
      <div style="overflow-x:auto;margin-top:8px">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px">
          <thead><tr style="background:var(--surface);color:var(--verde-txt)">
            <th style="padding:8px 10px;text-align:left">Veículo</th>
            <th style="padding:8px 10px;text-align:right">Fixo Mensal</th>
            <th style="padding:8px 10px;text-align:right">Diária</th>
          </tr></thead>
          <tbody>${linhas || '<tr><td colspan="3" style="padding:10px;text-align:center;color:var(--txt-sec)">Sem valores cadastrados.</td></tr>'}</tbody>
        </table>
      </div>
    </div>`;
}

// First: não tem diária. O valor sai da tabela de frete por faixa de KM, e a
// tabela é grande demais para o card — daí abrir no modal, uma de cada vez.
function cardValoresFirst(op) {
  return `
    <div class="card" style="border-left:3px solid var(--brand-green)">
      <div class="card-h">
        <div><div class="card-nome">🥇 ${esc(op.nome)}</div><div class="card-sub">${op.total_hubs || 0} hub(s) · pagamento por faixa de KM</div></div>
        <span class="tag" style="cursor:pointer" onclick="editarOperacaoDireto('${op.id}')">✏️ Editar</span>
      </div>
      <div class="alerta info" style="margin-top:10px">
        No First não existe fixo mensal nem diária: o frete de cada coleta sai da
        <strong>tabela por faixa de KM</strong>, medindo do 1º cliente até o CD e
        <strong>dobrando</strong> (ida + volta). A tabela vale até ${op.km_maximo || 1500} km rodados.
      </div>
      <div class="card-acoes">
        <button class="btn primario sm" onclick="abrirTabelaFrete('geral')">📊 Tabela · demais regiões</button>
        <button class="btn ghost sm" onclick="abrirTabelaFrete('mg')">📊 Tabela · Minas Gerais</button>
        <button class="btn ghost sm" onclick="abrirRegioesFirst()">📍 Ver as ${op.total_hubs || 0} regiões</button>
      </div>
    </div>`;
}

// A malha do First vista de dentro da Tabela de Valores, sem sair da tela.
async function abrirRegioesFirst() {
  abrirModal('m-regioes');
  const box = document.getElementById('mrg-conteudo');
  box.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    if (!S.hubsFirst) S.hubsFirst = await API.hubsFirst();
    const porUf = agruparHubsPorUf(S.hubsFirst);
    const ufs = Object.keys(porUf).sort((a, b) => (a === 'GERAL') - (b === 'GERAL') || a.localeCompare(b));
    document.getElementById('mrg-titulo').innerHTML =
      `Regiões do First <span>${S.hubsFirst.length}</span>`;
    box.innerHTML = ufs.map(uf => `
      <div class="hub-uf">
        <div class="hub-uf-h">
          <span class="hub-uf-sigla">${uf === 'GERAL' ? '🌐' : esc(uf)}</span>
          <span class="hub-uf-cont">${porUf[uf].length} região(ões)</span>
          <span class="tag">${uf === 'MG' ? '📊 tabela de Minas' : '📊 tabela geral'}</span>
        </div>
        <div class="hub-grade">
          ${porUf[uf].map(h => `
            <div class="hub-card" style="cursor:default">
              <div class="hub-cod">${esc(h.cod_hub)}</div>
              <div class="hub-cidade">${esc(h.cidade_hub)}</div>
              ${h.motoristas != null ? `<div class="hub-mot">${h.motoristas ? `👤 ${h.motoristas} motorista(s)` : 'sem motorista ainda'}</div>` : ''}
            </div>`).join('')}
        </div>
      </div>`).join('');
  } catch (e) { box.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
}

// ══════════════════════════════════════════════════════════
//  INDIQUE E GANHE
// ══════════════════════════════════════════════════════════
// O programa já rodava na conversa: um motorista trazia outro e recebia por
// isso. Sem registro, "quem indicou o fulano" virava discussão sem prova. O
// código nasce junto com o cadastro e acompanha o indicado desde a entrada.

const STATUS_INDIC = {
  cadastrado: { rotulo: 'Cadastrado',  badge: 'pendente',  ic: '📝',
                ajuda: 'O indicado se cadastrou. Falta o cadastro ser aprovado.' },
  aprovado:   { rotulo: 'Aprovado',    badge: 'em_analise', ic: '✅',
                ajuda: 'Cadastro aprovado. Falta o primeiro fechamento dele ser pago.' },
  liberado:   { rotulo: 'A receber',   badge: 'aprovado',  ic: '💰',
                ajuda: 'Tudo certo: a bonificação está liberada para pagamento.' },
  pago:       { rotulo: 'Pago',        badge: 'pago',      ic: '🎉',
                ajuda: 'Bonificação paga.' },
  recusado:   { rotulo: 'Recusado',    badge: 'reprovado', ic: '❌', ajuda: '' },
  cancelado:  { rotulo: 'Cancelado',   badge: 'cancelado', ic: '⚪', ajuda: '' },
};
const infoIndic = s => STATUS_INDIC[s] || { rotulo: s, badge: 'pendente', ic: '•', ajuda: '' };

// ── A tela do motorista ───────────────────────────────────
async function carregarMinhasIndicacoes() {
  const el = document.getElementById('indic-mot-conteudo');
  el.innerHTML = loading();
  pStart();
  try {
    const d = await API.minhasIndicacoes();
    const link = `${location.origin}/cadastro-motorista?indicacao=${encodeURIComponent(d.codigo || '')}`;

    el.innerHTML = `
      <div class="bloco" style="border-left:3px solid var(--brand-green)">
        <div class="bloco-titulo">🎁 Seu código de indicação</div>
        <p style="font-size:13px;color:var(--txt-sec);margin-bottom:12px">
          Passe o seu código para quem você quer trazer. Quando o cadastro dele for aprovado
          e o primeiro fechamento dele for pago, a sua bonificação de
          <strong>${moeda(d.valor_atual)}</strong> é liberada.
        </p>
        <div class="codigo-indic">
          <div class="codigo-indic-valor" id="meu-codigo-indic">${esc(d.codigo || '—')}</div>
          <button class="btn ghost sm" onclick="copiarTexto('${jsStr(d.codigo || '')}','Código copiado!')">📋 Copiar código</button>
        </div>
        <div class="card-acoes" style="margin-top:12px">
          <button class="btn primario sm" onclick="copiarTexto('${jsStr(link)}','Link copiado!')">🔗 Copiar link de cadastro</button>
          <a class="btn ghost sm" target="_blank" rel="noopener"
             href="https://wa.me/?text=${encodeURIComponent(`Vem dirigir comigo na imediato nexway! Use o meu código de indicação ${d.codigo || ''} no cadastro: ${link}`)}">
            💬 Enviar no WhatsApp
          </a>
        </div>
      </div>

      <div class="stats">
        <div class="stat destaque"><div class="stat-v">${moeda(d.a_receber)}</div><div class="stat-r">A receber</div></div>
        <div class="stat"><div class="stat-v">${moeda(d.recebido)}</div><div class="stat-r">Já recebido</div></div>
        <div class="stat"><div class="stat-v">${d.em_andamento}</div><div class="stat-r">Em andamento</div></div>
        <div class="stat"><div class="stat-v">${d.total}</div><div class="stat-r">Total de indicações</div></div>
      </div>

      <div class="bloco">
        <div class="bloco-titulo">👥 Quem você indicou</div>
        ${d.indicacoes.length ? `<div class="cards">${d.indicacoes.map(i => {
          const st = infoIndic(i.status);
          return `
          <div class="card">
            <div class="card-h">
              <div>
                <div class="card-nome">${st.ic} ${esc(i.indicado_nome || i.nome_indicado || 'Cadastro em andamento')}</div>
                <div class="card-sub">Indicado em ${fData(i.criado_em)}</div>
              </div>
              <span class="badge ${st.badge}">${st.rotulo}</span>
            </div>
            <div class="card-meta">
              <span class="tag">💰 ${moeda(i.valor)}</span>
              ${i.pago_em ? `<span class="tag">🎉 Pago em ${fData(i.pago_em)}</span>` : ''}
            </div>
            ${st.ajuda ? `<div class="indic-passo">${esc(st.ajuda)}</div>` : ''}
            ${i.motivo ? `<div class="indic-passo" style="border-left-color:#E05878">${esc(i.motivo)}</div>` : ''}
          </div>`; }).join('')}</div>`
          : vazio('👥','Você ainda não indicou ninguém. Mande o seu código para quem dirige bem!')}
      </div>

      <div class="bloco">
        <div class="bloco-titulo">❓ Como funciona</div>
        <div class="first-passos">
          <div class="first-passo"><span class="first-passo-n">1</span><div>Você passa o <strong>seu código</strong> para o motorista que quer indicar.</div></div>
          <div class="first-passo"><span class="first-passo-n">2</span><div>Ele usa o código no cadastro — é o que registra que a indicação foi sua.</div></div>
          <div class="first-passo"><span class="first-passo-n">3</span><div>O cadastro dele é <strong>aprovado</strong> pelo escritório.</div></div>
          <div class="first-passo"><span class="first-passo-n">4</span><div>Ele roda e recebe o <strong>primeiro fechamento</strong>. Aí a sua bonificação é liberada.</div></div>
        </div>
      </div>`;
  } catch (e) { el.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}

// ── Imagens buscadas só quando alguém quer ver ────────────
// A lista traz apenas o aviso de que existe foto; o arquivo vem agora, de um
// item só. É o que evita a tela de ocorrências baixar dezenas de MB de fotos
// que ninguém vai abrir.
async function verFotoOcorrencia(id) {
  pStart();
  try {
    const { foto } = await API.fotoOcorrencia(id);
    abrirLightbox(urlSegura(foto));
  } catch (e) { toast('erro', e.message); }
  finally { pEnd(); }
}

async function verComprovanteDesconto(id) {
  pStart();
  try {
    const { comprovante } = await API.comprovanteDesconto(id);
    abrirArquivoEmJanela(comprovante, 'Comprovante do desconto');
  } catch (e) { toast('erro', e.message); }
  finally { pEnd(); }
}

// Abre imagem ou PDF numa aba nova, sem gravar nada em disco.
function abrirArquivoEmJanela(dataUrl, titulo) {
  const url = urlSegura(dataUrl);
  if (!url) { toast('erro', 'Arquivo inválido.'); return; }
  const janela = window.open('', '_blank');
  if (!janela) { toast('erro', 'Libere as janelas pop-up para ver o arquivo.'); return; }
  const ehPdf = String(url).startsWith('data:application/pdf');
  janela.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(titulo || 'Arquivo')}</title>
    <style>body{margin:0;background:#0B1120;display:flex;align-items:center;justify-content:center;min-height:100vh}
      img{max-width:100%;max-height:100vh}iframe{border:0;width:100vw;height:100vh}</style>
    ${ehPdf ? `<iframe src="${url}"></iframe>` : `<img src="${url}" alt="${esc(titulo || '')}">`}`);
  janela.document.close();
}

async function copiarTexto(texto, mensagem) {
  try {
    await navigator.clipboard.writeText(texto);
    toast('ok', mensagem || 'Copiado!');
  } catch {
    // Sem permissão de área de transferência (acontece em webview antigo):
    // mostra o texto para a pessoa copiar na mão em vez de falhar calada.
    prompt('Copie o texto abaixo:', texto);
  }
}

// ── O controle do escritório ──────────────────────────────
function tabIndic(btn, status) {
  S.filtroIndic = status;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarIndicacoes();
}

async function carregarIndicacoes() {
  const lista = document.getElementById('lista-indic');
  lista.innerHTML = loading();
  pStart();
  try {
    const p = {};
    if (S.filtroIndic) p.status = S.filtroIndic;
    const busca = (document.getElementById('busca-indic')?.value || '').trim();
    if (busca) p.busca = busca;

    const d = await API.indicacoes(p);
    const podeDecidir = !!S.user?.permissoes?.indicacoes;

    document.getElementById('stats-indic').innerHTML = `
      <div class="stat destaque"><div class="stat-v">${moeda(d.totais.a_pagar)}</div><div class="stat-r">A pagar</div></div>
      <div class="stat"><div class="stat-v">${moeda(d.totais.pago)}</div><div class="stat-r">Já pago</div></div>
      <div class="stat"><div class="stat-v">${d.totais.em_andamento}</div><div class="stat-r">Em andamento</div></div>
      <div class="stat"><div class="stat-v">${d.totais.total}</div><div class="stat-r">Total</div></div>`;

    const campoValor = document.getElementById('indic-valor-padrao');
    if (campoValor && !campoValor.value) campoValor.value = d.valor_padrao;

    if (!d.indicacoes.length) {
      lista.innerHTML = vazio('🎁', busca || S.filtroIndic
        ? 'Nenhuma indicação com esse filtro.'
        : 'Nenhuma indicação registrada ainda.');
      return;
    }

    lista.innerHTML = d.indicacoes.map(i => {
      const st = infoIndic(i.status);
      return `
      <div class="card">
        <div class="card-h">
          <div>
            <div class="card-nome">${st.ic} ${esc(i.indicador_nome)} <span style="color:var(--txt-sec);font-weight:500">indicou</span> ${esc(i.indicado_nome || '—')}</div>
            <div class="card-sub">${fData(i.criado_em)}${i.codigo_usado ? ` · código ${esc(i.codigo_usado)}` : ''} · ${esc(i.origem)}</div>
          </div>
          <span class="badge ${st.badge}">${st.rotulo}</span>
        </div>
        <div class="card-meta">
          <span class="tag">💰 ${moeda(i.valor)}</span>
          ${i.indicado_status ? `<span class="tag">Indicado: ${esc(i.indicado_status)}</span>` : ''}
          ${i.aprovado_em ? `<span class="tag">✅ aprovado ${fData(i.aprovado_em)}</span>` : ''}
          ${i.liberado_em ? `<span class="tag">💰 liberado ${fData(i.liberado_em)}</span>` : ''}
          ${i.pago_em ? `<span class="tag">🎉 pago ${fData(i.pago_em)}</span>` : ''}
        </div>
        ${st.ajuda && ['cadastrado','aprovado'].includes(i.status) ? `<div class="indic-passo">${esc(st.ajuda)}</div>` : ''}
        ${i.motivo ? `<div class="indic-passo" style="border-left-color:#E05878">${esc(i.motivo)}</div>` : ''}
        ${podeDecidir ? `
          <div class="card-acoes">
            ${i.status === 'liberado' ? `<button class="btn sm" style="background:var(--verde-fundo);color:#fff" onclick="pagarIndicacao('${jsStr(i.id)}')">💰 Marcar como paga</button>` : ''}
            ${i.status === 'aprovado' ? `<button class="btn ghost sm" onclick="liberarIndicacao('${jsStr(i.id)}')">Liberar sem esperar o fechamento</button>` : ''}
            ${['cadastrado','aprovado','liberado'].includes(i.status)
              ? `<button class="btn ghost sm" onclick="abrirValorIndicacao('${jsStr(i.id)}',${Number(i.valor)})">✏️ Valor</button>
                 <button class="btn ghost sm" onclick="recusarIndicacao('${jsStr(i.id)}')">Recusar</button>` : ''}
          </div>` : ''}
      </div>`;
    }).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}

async function mudarIndicacao(id, corpo, mensagem) {
  try {
    await API.atualizarIndicacao(id, corpo);
    toast('ok', mensagem);
    carregarIndicacoes();
  } catch (e) { toast('erro', e.message); }
}

function pagarIndicacao(id) {
  confirmarAcao({
    titulo: 'Marcar esta indicação como paga?',
    texto: 'O motorista é avisado de que a bonificação foi paga.',
    icone: '💰', textoOk: 'Confirmar pagamento',
    aoConfirmar: () => mudarIndicacao(id, { status: 'pago' }, 'Indicação paga!'),
  });
}

function liberarIndicacao(id) {
  confirmarAcao({
    titulo: 'Liberar antes do primeiro fechamento?',
    texto: 'A regra é liberar só depois que o indicado recebe o primeiro fechamento. Liberar agora é uma exceção — ela fica registrada na auditoria.',
    icone: '⚠️', textoOk: 'Liberar mesmo assim',
    aoConfirmar: () => mudarIndicacao(id, { status: 'liberado' }, 'Indicação liberada.'),
  });
}

function recusarIndicacao(id) {
  const motivo = prompt('Por que esta indicação está sendo recusada?\n(o motorista lê exatamente este texto)');
  if (motivo === null) return;
  if (!motivo.trim()) { toast('erro', 'Escreva o motivo — o motorista lê essa mensagem.'); return; }
  mudarIndicacao(id, { status: 'recusado', motivo: motivo.trim() }, 'Indicação recusada.');
}

function abrirValorIndicacao(id, atual) {
  const novo = prompt('Valor desta indicação (R$):', String(atual || ''));
  if (novo === null) return;
  const n = Number(String(novo).replace(',', '.'));
  if (!isFinite(n) || n < 0) { toast('erro', 'Valor inválido.'); return; }
  mudarIndicacao(id, { valor: n }, 'Valor atualizado.');
}

async function salvarValorIndicacao() {
  const msg = document.getElementById('indic-valor-msg');
  msg.style.display = 'none';
  const valor = Number(v('indic-valor-padrao').value);
  if (!isFinite(valor) || valor < 0) { toast('erro', 'Informe um valor válido.'); return; }
  try {
    await API.salvarValorIndicacao(valor);
    msg.className = 'alerta ok';
    msg.textContent = `✅ Novo valor padrão: ${moeda(valor)}. Vale para as próximas indicações.`;
    msg.style.display = '';
    carregarIndicacoes();
  } catch (e) {
    msg.className = 'alerta erro';
    msg.textContent = e.message;
    msg.style.display = '';
  }
}

// Lançamento manual: a indicação que aconteceu por telefone, sem código.
async function abrirNovaIndicacao() {
  document.getElementById('mni-erro').style.display = 'none';
  v('mni-valor').value = '';
  abrirModal('m-nova-indic');
  for (const id of ['mni-indicador', 'mni-indicado']) {
    const sel = v(id);
    sel.innerHTML = '<option>Carregando…</option>';
  }
  try {
    const { dados } = await API.motoristas({ limit: 500 });
    const opcoes = '<option value="">— Selecione —</option>' +
      dados.map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join('');
    v('mni-indicador').innerHTML = opcoes;
    v('mni-indicado').innerHTML  = opcoes;
    const { valor } = await API.valorIndicacao();
    v('mni-valor').placeholder = String(valor);
  } catch (e) {
    ['mni-indicador', 'mni-indicado'].forEach(id => { v(id).innerHTML = '<option value="">Erro ao carregar</option>'; });
    toast('erro', e.message);
  }
}

async function salvarNovaIndicacao() {
  const erroEl = document.getElementById('mni-erro');
  erroEl.style.display = 'none';
  try {
    await API.criarIndicacao({
      id_indicador: v('mni-indicador').value,
      id_indicado:  v('mni-indicado').value,
      valor: v('mni-valor').value || undefined,
    });
    fechar('m-nova-indic');
    toast('ok', 'Indicação registrada!');
    carregarIndicacoes();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── FEEDBACKS ─────────────────────────────────────────────
function tabFb(btn,status) { S.filtroFb=status; btn.closest('.tabs').querySelectorAll('.tab').forEach(t=>t.classList.remove('ativo')); btn.classList.add('ativo'); carregarFb(); }

async function carregarFb() {
  const lista = document.getElementById('lista-fb');
  lista.innerHTML = loading();
  pStart();
  try {
    const p = {};
    if (S.filtroFb) p.status = S.filtroFb;
    const fbs = await API.feedbacks(p);
    if (!fbs.length) { lista.innerHTML = vazio('💬','Nenhum feedback.'); return; }
    const icons = {elogio:'👍',reclamacao:'👎',sugestao:'💡',ocorrencia:'🚨'};
    const setores = {operacao:'🚚 Operação',captacao:'🧲 Captação',financeiro:'💰 Financeiro'};
    lista.innerHTML = fbs.map(f => `
      <div class="card">
        <div class="card-h">
          <div><span class="badge ${f.tipo}">${icons[f.tipo]||''} ${f.tipo}</span><div class="card-sub" style="margin-top:6px">👤 ${esc(f.motorista_nome||'–')}</div></div>
          <span class="badge ${f.status}">${lStatus(f.status)}</span>
        </div>
        <div class="card-body" style="margin-top:8px;padding:10px;background:var(--surface);border-radius:8px">${esc(f.mensagem)}</div>
        <div class="card-meta"><span class="tag">📅 ${fDataH(f.criado_em)}</span><span class="tag">${setores[f.setor]||setores.operacao}</span></div>
        ${f.resposta ? `
          <div style="margin-top:10px;padding:10px 12px;background:var(--verde-dim);border-left:3px solid var(--brand-green);border-radius:0 8px 8px 0">
            <div style="font-size:11px;font-weight:700;color:var(--verde-txt);text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px">Resposta do administrador</div>
            <div style="font-size:13px;color:var(--txt)">${esc(f.resposta)}</div>
          </div>` : ''}
        ${f.status!=='resolvido'&&S.user?.perfil!=='motorista'?`
          <div class="card-acoes">
            ${f.status==='aberto'?`<button class="btn ghost sm" onclick="mudaFb('${f.id}','em_analise')">🔍 Analisar</button>`:''}
            <button class="btn ghost sm" data-fb-id="${f.id}" data-fb-resposta="${esc(f.resposta||'')}" onclick="abrirResponderFb(this)">💬 ${f.resposta?'Editar resposta':'Responder'}</button>
            <button class="btn sm" style="background:var(--verde-fundo);color:#fff" onclick="mudaFb('${f.id}','resolvido')">✅ Resolver</button>
          </div>` : ''}
      </div>`).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}
async function abrirFb() {
  const sel=v('mfb-mot'); const motDiv=document.querySelector('#m-fb .admin-only');
  document.getElementById('mfb-erro').style.display='none';
  abrirModal('m-fb');
  if (S.user?.perfil!=='motorista') {
    sel.innerHTML='<option>Carregando…</option>';
    try{const{dados}=await API.motoristas({limit:500}); sel.innerHTML=dados.map(m=>`<option value="${m.id}">${esc(m.nome)}</option>`).join(''); }catch{sel.innerHTML='<option>Erro</option>';}
  }
}
async function salvarFb() {
  const erroEl=document.getElementById('mfb-erro'); erroEl.style.display='none';
  const id_motorista = S.user?.perfil==='motorista' ? S.user.id : v('mfb-mot').value;
  try { await API.criarFb({id_motorista,tipo:v('mfb-tipo').value,setor:v('mfb-setor').value,mensagem:v('mfb-msg').value.trim()}); fecharModal('m-fb'); toast('ok','Feedback enviado!'); carregarFb(); }
  catch (e) { erroEl.textContent=e.message; erroEl.style.display=''; }
}
async function mudaFb(id,status) { try{await API.statusFb(id,status); carregarFb();}catch(e){toast('erro',e.message);} }

function abrirResponderFb(el) {
  v('rfb-id').value = el.dataset.fbId;
  v('rfb-texto').value = el.dataset.fbResposta || '';
  abrirModal('m-responder-fb');
}
async function salvarRespostaFb() {
  const erroEl = document.getElementById('rfb-erro');
  erroEl.style.display = 'none';
  try {
    await API.responderFb(v('rfb-id').value, v('rfb-texto').value.trim());
    fechar('m-responder-fb');
    toast('ok', 'Resposta enviada!');
    carregarFb();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── SININHO DE NOTIFICAÇÕES ───────────────────────────────
// O motorista mandava a solicitação e ficava no escuro: só descobria a
// aprovação ou a reprovação se resolvesse abrir a tela por conta própria.
const ICONE_NOTIF = {
  fechamento_aprovado: '✅', fechamento_reprovado: '❌', fechamento_em_analise: '🔍',
  ocorrencia_respondida: '💬', ocorrencia_resolvida: '✅', ocorrencia_em_analise: '🔍',
  comprovante_aprovado: '✅', comprovante_reprovado: '❌',
  cadastro_aprovado: '🎉', cadastro_suspenso: '⚠️', cadastro_inativo: '⚠️',
};

function fQuando(iso) {
  const d = new Date(iso);
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (min < 1)    return 'agora';
  if (min < 60)   return `há ${min} min`;
  if (min < 1440) return `há ${Math.floor(min / 60)}h`;
  if (min < 2880) return 'ontem';
  return fData(iso);
}

async function carregarNotificacoes() {
  if (!S.user) return;
  try {
    const { nao_lidas, notificacoes } = await API.notificacoes();
    S.notificacoes = notificacoes;
    const cont = document.getElementById('sino-contador');
    const sino = document.getElementById('sino');
    if (cont) {
      cont.textContent = nao_lidas > 9 ? '9+' : String(nao_lidas);
      cont.style.display = nao_lidas ? '' : 'none';
    }
    if (sino) sino.classList.toggle('tem-novas', nao_lidas > 0);
    renderNotificacoes();
  } catch {}
}

function renderNotificacoes() {
  const lista = document.getElementById('sino-lista');
  if (!lista) return;
  const ns = S.notificacoes || [];
  if (!ns.length) {
    lista.innerHTML = '<p class="sino-vazio">Nada por aqui ainda.<br>Avisamos você quando algo mudar.</p>';
    return;
  }
  lista.innerHTML = ns.map(n => `
    <div class="sino-item${n.lida ? '' : ' nao-lida'}" onclick="abrirNotificacao('${jsStr(n.id)}','${jsStr(n.secao || '')}')">
      <div class="sino-ic">${ICONE_NOTIF[n.tipo] || '🔔'}</div>
      <div class="sino-txt">
        <div class="sino-titulo">${esc(n.titulo)}</div>
        ${n.mensagem ? `<div class="sino-msg">${esc(n.mensagem)}</div>` : ''}
        <div class="sino-quando">${fQuando(n.criado_em)}</div>
      </div>
    </div>`).join('');
}

function toggleNotificacoes() {
  const painel = document.getElementById('sino-painel');
  const abrindo = !painel.classList.contains('aberto');
  painel.classList.toggle('aberto', abrindo);
  if (abrindo) carregarNotificacoes();
}

// Fecha ao clicar fora — senão o painel fica preso na tela.
document.addEventListener('click', e => {
  const painel = document.getElementById('sino-painel');
  if (painel?.classList.contains('aberto') && !e.target.closest('.sino-wrap')) {
    painel.classList.remove('aberto');
  }
});

async function abrirNotificacao(id, secao) {
  try { await API.marcarNotifLidas([id]); } catch {}
  document.getElementById('sino-painel').classList.remove('aberto');
  if (secao && podeAbrir(secao)) ir(secao);
  carregarNotificacoes();
}

async function marcarTodasLidas() {
  try { await API.marcarNotifLidas(); carregarNotificacoes(); }
  catch (e) { toast('erro', e.message); }
}

// ── OCORRÊNCIAS DE ROTA ───────────────────────────────────
// Coisa diferente de Feedback: aqui é problema que aconteceu NA ROTA. Enquanto
// os dois moravam na mesma lista, um acidente ficava embaixo de um elogio.
const TIPOS_OCOR = {
  atraso:   { ic: '⏱️', nome: 'Atraso' },
  avaria:   { ic: '📦', nome: 'Avaria na carga' },
  carga:    { ic: '🧾', nome: 'Problema com a carga' },
  veiculo:  { ic: '🔧', nome: 'Problema no veículo' },
  acidente: { ic: '🚨', nome: 'Acidente' },
  via:      { ic: '🛣️', nome: 'Problema na via' },
  cliente:  { ic: '🏢', nome: 'Problema no cliente / CD' },
  roubo:    { ic: '🔒', nome: 'Roubo ou tentativa' },
  outro:    { ic: '📝', nome: 'Outro' },
};
const GRAVIDADE_OCOR = {
  alta:  { ic: '🔴', nome: 'Alta' },
  media: { ic: '🟡', nome: 'Média' },
  baixa: { ic: '🟢', nome: 'Baixa' },
};
const lStatusOcor = s => ({ aberta: 'Aberta', em_analise: 'Em análise', resolvida: 'Resolvida' }[s] || s);

function tabOcor(btn, status) {
  S.filtroOcor = status;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarOcorrencias();
}

async function carregarOcorrencias() {
  const lista = document.getElementById('lista-ocor');
  if (!lista) return;
  mostrarRomaneioSeFirst();
  lista.innerHTML = loading();
  pStart();
  try {
    const p = {};
    if (S.filtroOcor) p.status = S.filtroOcor;
    S.ocorrencias = await API.ocorrencias(p);
    renderOcorrencias();
  } catch (e) {
    lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  } finally { pEnd(); }
}

// O romaneio de devolução é documento da operação First. Aparece na aba de
// Ocorrências porque é exatamente ali que a devolução vira um registro.
async function mostrarRomaneioSeFirst() {
  const bloco = document.getElementById('bloco-romaneio');
  if (!bloco) return;
  if (S.user?.perfil !== 'motorista') { bloco.style.display = 'none'; return; }
  try {
    if (S.minhaOperacao === undefined) S.minhaOperacao = await API.minhaOperacao();
    bloco.style.display = S.minhaOperacao?.tipo === 'first' ? '' : 'none';
  } catch { bloco.style.display = 'none'; }
}

function renderOcorrencias() {
  const lista = document.getElementById('lista-ocor');
  if (!lista) return;
  const termo = normalizar(document.getElementById('busca-ocor')?.value || '');
  const dados = (S.ocorrencias || []).filter(o => !termo ||
    normalizar(o.motorista_nome).includes(termo) ||
    normalizar(o.local).includes(termo) ||
    normalizar(o.descricao).includes(termo));

  if (!dados.length) {
    lista.innerHTML = vazio('✅', termo ? 'Nada encontrado com esse termo.' : 'Nenhuma ocorrência registrada.');
    return;
  }

  const equipe = S.user?.perfil !== 'motorista';
  lista.innerHTML = dados.map(o => {
    const t = TIPOS_OCOR[o.tipo] || TIPOS_OCOR.outro;
    const g = GRAVIDADE_OCOR[o.gravidade] || GRAVIDADE_OCOR.media;
    return `
      <div class="card">
        <div class="card-h">
          <div>
            <div class="card-nome">${t.ic} ${esc(t.nome)}</div>
            <div class="card-sub">👤 ${esc(o.motorista_nome || '–')}</div>
          </div>
          <div style="text-align:right;display:flex;flex-direction:column;gap:5px;align-items:flex-end">
            <span class="badge ${o.status}">${lStatusOcor(o.status)}</span>
            <span class="badge ${o.gravidade}">${g.ic} ${g.nome}</span>
          </div>
        </div>

        <div style="display:flex;gap:10px;margin-top:10px;align-items:flex-start">
          ${o.tem_foto ? `<button class="ocor-foto-btn" onclick="verFotoOcorrencia('${jsStr(o.id)}')" title="Ver a foto">📷<span>Ver foto</span></button>` : ''}
          <div class="ocor-desc" style="flex:1;margin-top:0">${esc(o.descricao)}</div>
        </div>

        <div class="card-meta">
          <span class="tag">📅 ${fData(o.data_ocorrencia)}</span>
          ${o.local ? `<span class="tag">📍 ${esc(o.local)}</span>` : ''}
          ${o.rota_origem ? `<span class="tag">🚚 ${esc(o.rota_origem)} → ${esc(o.rota_destino)}</span>` : ''}
        </div>

        ${o.resposta ? `
          <div class="ocor-resposta">
            <div class="ocor-resposta-tit">Resposta${o.respondido_por_nome ? ' de ' + esc(o.respondido_por_nome) : ''}</div>
            <div style="font-size:13px;color:var(--txt)">${esc(o.resposta)}</div>
          </div>` : ''}

        ${equipe && o.status !== 'resolvida' ? `
          <div class="card-acoes">
            ${o.status === 'aberta' ? `<button class="btn ghost sm" onclick="mudaOcor('${o.id}','em_analise')">🔍 Analisar</button>` : ''}
            <button class="btn ghost sm" data-oc-id="${o.id}" data-oc-resposta="${esc(o.resposta || '')}" onclick="abrirResponderOcor(this)">💬 ${o.resposta ? 'Editar resposta' : 'Responder'}</button>
            <button class="btn sm" style="background:var(--verde-fundo);color:#fff" onclick="mudaOcor('${o.id}','resolvida')">✅ Resolver</button>
          </div>` : ''}
      </div>`;
  }).join('');
}

async function mudaOcor(id, status) {
  try { await API.statusOcor(id, status); carregarOcorrencias(); }
  catch (e) { toast('erro', e.message); }
}

async function abrirOcor() {
  document.getElementById('moc-erro').style.display = 'none';
  v('moc-desc').value = ''; v('moc-local').value = '';
  v('moc-data').value = new Date().toISOString().slice(0, 10);
  v('moc-data').max   = new Date().toISOString().slice(0, 10);
  v('moc-foto').value = '';
  document.getElementById('moc-foto-nome').textContent = 'Clique ou arraste uma foto aqui';
  document.getElementById('drop-moc-foto').classList.remove('preenchido');
  S.fotoOcorrencia = null;
  abrirModal('m-ocor');

  // Motorista registra a própria ocorrência; a equipe escolhe de quem é.
  if (S.user?.perfil !== 'motorista') {
    const sel = v('moc-mot');
    sel.innerHTML = '<option>Carregando…</option>';
    try {
      const { dados } = await API.motoristas({ limit: 500 });
      sel.innerHTML = dados.map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join('');
    } catch { sel.innerHTML = '<option value="">Erro ao carregar</option>'; }
  }

  // Rotas para amarrar a ocorrência (as do motorista, quando é ele quem abre)
  const selR = v('moc-rota');
  selR.innerHTML = '<option value="">— Nenhuma / não está na lista —</option>';
  try {
    const r = await API.rotas({ limit: 60 });
    const rotas = r.dados || r;
    selR.innerHTML += rotas.map(x =>
      `<option value="${x.id}">${fData(x.data_viagem)} · ${esc(x.origem)} → ${esc(x.destino)}</option>`).join('');
  } catch {}
}

async function prepararFotoOcorrencia(input) {
  const r = await receberArquivo(input, { rotulo: 'Foto',
    idNome: 'moc-foto-nome', idDrop: 'drop-moc-foto' });
  S.fotoOcorrencia = r ? r.dados : null;
}

async function salvarOcor() {
  const erroEl = document.getElementById('moc-erro');
  erroEl.style.display = 'none';
  const corpo = {
    id_motorista: S.user?.perfil === 'motorista' ? S.user.id : v('moc-mot').value,
    tipo:        v('moc-tipo').value,
    gravidade:   v('moc-gravidade').value,
    data_ocorrencia: v('moc-data').value,
    local:       v('moc-local').value.trim() || undefined,
    id_rota:     v('moc-rota').value || undefined,
    descricao:   v('moc-desc').value.trim(),
    foto:        S.fotoOcorrencia || undefined,
  };
  try {
    await API.criarOcor(corpo);
    fecharModal('m-ocor');
    toast('ok', 'Ocorrência registrada!');
    carregarOcorrencias();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

function abrirResponderOcor(el) {
  v('roc-id').value = el.dataset.ocId;
  v('roc-texto').value = el.dataset.ocResposta || '';
  document.getElementById('roc-erro').style.display = 'none';
  abrirModal('m-resp-ocor');
}
async function salvarRespostaOcor() {
  const erroEl = document.getElementById('roc-erro');
  erroEl.style.display = 'none';
  try {
    await API.responderOcor(v('roc-id').value, v('roc-texto').value.trim());
    fechar('m-resp-ocor');
    toast('ok', 'Resposta enviada!');
    carregarOcorrencias();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ── CONFIG ────────────────────────────────────────────────
async function carregarConfig() {
  try {
    const cfg = S.user?.permissoes?.integracoes === false ? {} : await API.getCfg().catch(()=>({}));
    if (cfg.zapi_instance) document.getElementById('cfg-inst').value = cfg.zapi_instance;
    if (cfg.numero_admin)  document.getElementById('cfg-num').value  = cfg.numero_admin;
    if (S.user?.perfil === 'admin') carregarUsuarios();
  } catch {}
  carregarBloco2fa();
  carregarDispositivos();
  carregarPainelSeguranca();
}
async function salvarCfg() {
  const res=document.getElementById('cfg-res');
  try {
    await API.salvarCfg({zapi_instance:document.getElementById('cfg-inst').value.trim(),zapi_token:document.getElementById('cfg-tok').value.trim()||undefined,zapi_client_token:document.getElementById('cfg-ctok').value.trim()||undefined,numero_admin:document.getElementById('cfg-num').value.trim()||undefined});
    res.className='alerta ok'; res.textContent='✅ Configuração salva!'; res.style.display='';
  } catch(e){ res.className='alerta erro'; res.textContent='❌ '+e.message; res.style.display=''; }
}
async function testarWpp() {
  const res=document.getElementById('cfg-res');
  res.className='alerta aviso'; res.textContent='⏳ Enviando…'; res.style.display='';
  try { const r=await API.testarWpp(document.getElementById('cfg-num').value); res.className=r.ok?'alerta ok':'alerta erro'; res.textContent=r.ok?'✅ Mensagem enviada!':'❌ Falha: '+JSON.stringify(r); }
  catch(e){ res.className='alerta erro'; res.textContent='❌ '+e.message; }
}
let usuariosCache = [];
const NOMES_PERFIL = { admin:'Admin', operador:'Operador', colaborador:'Colaborador' };
const NOMES_SETOR  = { operacao:'Operação', captacao:'Captação', financeiro:'Financeiro' };

async function carregarUsuarios() {
  const lista = document.getElementById('lista-usuarios');
  try {
    usuariosCache = await API.usuarios();
    renderUsuarios(usuariosCache);
  } catch (e) {
    lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

function filtrarUsuarios() {
  const termo = normalizar(v('busca-usuarios').value);
  if (!termo) return renderUsuarios(usuariosCache);
  renderUsuarios(usuariosCache.filter(u =>
    normalizar(u.nome).includes(termo) ||
    normalizar(u.email).includes(termo) ||
    normalizar(NOMES_PERFIL[u.perfil] || u.perfil).includes(termo) ||
    normalizar(NOMES_SETOR[u.setor] || u.setor || '').includes(termo)
  ));
}

function renderUsuarios(us) {
  const lista = document.getElementById('lista-usuarios');
  if (!lista) return;
  if (!us.length) { lista.innerHTML = vazio('👤', 'Nenhum usuário encontrado.'); return; }
  lista.innerHTML = us.map(u => `
    <div class="card ${u.ativo ? '' : 'inativo'}" style="cursor:pointer" onclick="abrirEdicaoUsuario('${u.id}')">
      <div class="card-h">
        <div>
          <div class="card-nome">👤 ${esc(u.nome)}</div>
          <div class="card-sub">${esc(u.email)}${u.setor ? ' · ' + esc(NOMES_SETOR[u.setor] || u.setor) : ''}</div>
        </div>
        <span class="badge ${u.ativo ? 'aprovado' : 'inativo'}">${esc(NOMES_PERFIL[u.perfil] || u.perfil)}</span>
      </div>
      <div class="card-meta">
        ${u.ativo ? '' : '<span class="tag verm">🚫 Conta desativada</span>'}
        <span class="tag ${u.totp_ativo ? 'lima' : 'lar'}">${u.totp_ativo ? '🔐 2FA ativo' : '🔓 Sem 2FA'}</span>
        ${u.bloqueado_ate && new Date(u.bloqueado_ate) > new Date() ? '<span class="tag verm">⏱ Bloqueada por tentativas</span>' : ''}
        <span class="tag">${u.ultimo_login ? '🕘 Último acesso: ' + fDataH(u.ultimo_login) : '⏳ Nunca acessou'}</span>
      </div>
    </div>`).join('');
}

// ── Cadastro direto de usuário (sem link de convite) ──────
function aoTrocarPerfilNovoUsuario() {
  document.getElementById('nu-setor-campo').style.display = v('nu-perfil').value === 'colaborador' ? '' : 'none';
}
function gerarSenhaNovoUsuario() { v('nu-senha').value = senhaAleatoria(); }
function gerarSenhaEdicaoUsuario() { v('eu-senha').value = senhaAleatoria(); }

let ultimoAcessoCriado = '';
async function criarUsuarioDireto() {
  const erroEl = document.getElementById('nu-erro');
  erroEl.style.display = 'none';

  const perfil = v('nu-perfil').value;
  const corpo = {
    nome:  v('nu-nome').value.trim(),
    email: v('nu-email').value.trim(),
    senha: v('nu-senha').value,
    perfil,
    setor: perfil === 'colaborador' ? v('nu-setor').value : undefined,
  };

  if (!corpo.nome)  return mostrarErroNovoUsuario('Informe o nome completo.');
  if (!corpo.email) return mostrarErroNovoUsuario('Informe o e-mail de login.');
  if (!corpo.senha || corpo.senha.length < 8) {
    return mostrarErroNovoUsuario('A senha inicial precisa de no mínimo 8 caracteres — clique no 🎲 para gerar uma.');
  }

  try {
    const u = await API.criarUsuario(corpo);
    ultimoAcessoCriado =
      `Acesso ao TransLog — imediato nexway\n` +
      `${location.origin}\n\n` +
      `Login: ${u.email}\n` +
      `Senha: ${corpo.senha}\n\n` +
      `Troque a senha no primeiro acesso, em Configurações.`;

    document.getElementById('nu-res-txt').textContent =
      `✅ ${u.nome} cadastrado como ${NOMES_PERFIL[u.perfil] || u.perfil}.\n\nLogin: ${u.email}\nSenha: ${corpo.senha}`;
    document.getElementById('nu-resultado').style.display = '';
    limpar(['nu-nome','nu-email','nu-senha']);
    toast('ok', 'Usuário criado! Copie os dados de acesso.');
    carregarUsuarios();
  } catch (e) { mostrarErroNovoUsuario(e.message); }
}
function mostrarErroNovoUsuario(msg) {
  const el = document.getElementById('nu-erro');
  el.textContent = msg; el.style.display = '';
}
function copiarAcesso() { copiarTexto(ultimoAcessoCriado, 'Dados de acesso copiados!'); }

function toggleSetorEdicaoUsuario() {
  document.getElementById('eu-setor-campo').style.display = v('eu-perfil').value === 'colaborador' ? '' : 'none';
}
function abrirEdicaoUsuario(id) {
  const u = usuariosCache.find(x => x.id === id);
  if (!u) return;
  v('eu-id').value = u.id;
  document.getElementById('eu-nome').textContent = u.nome;
  v('eu-perfil').value = u.perfil;
  v('eu-setor').value = u.setor || 'operacao';
  v('eu-ativo').checked = u.ativo;
  v('eu-senha').value = '';
  document.getElementById('eu-2fa-bloco').style.display = u.totp_ativo ? '' : 'none';
  toggleSetorEdicaoUsuario();
  document.getElementById('eu-erro').style.display = 'none';
  document.getElementById('eu-ok').style.display = 'none';
  abrirModal('m-editar-usuario');
}
async function salvarEdicaoUsuario() {
  const erroEl = document.getElementById('eu-erro');
  const okEl   = document.getElementById('eu-ok');
  erroEl.style.display = 'none'; okEl.style.display = 'none';

  const id = v('eu-id').value;
  const senhaNova = v('eu-senha').value.trim();
  if (senhaNova && senhaNova.length < 8) {
    erroEl.textContent = 'A nova senha precisa de no mínimo 8 caracteres.';
    erroEl.style.display = '';
    return;
  }

  try {
    await API.editarUsuario(id, {
      perfil: v('eu-perfil').value,
      setor: v('eu-perfil').value === 'colaborador' ? v('eu-setor').value : undefined,
      ativo: v('eu-ativo').checked,
    });
    if (senhaNova) {
      await API.senhaUsuario(id, senhaNova);
      await copiarTexto(`Login: ${(usuariosCache.find(x => x.id === id) || {}).email}\nSenha: ${senhaNova}`, 'Novos dados de acesso copiados!');
    }
    fechar('m-editar-usuario');
    toast('ok', senhaNova ? 'Usuário atualizado e senha redefinida!' : 'Usuário atualizado!');
    carregarUsuarios();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}
function resetar2faUsuario() {
  const id = v('eu-id').value;
  const u  = usuariosCache.find(x => x.id === id);
  if (!u) return;
  confirmarAcao({
    titulo: `Desligar duas etapas de ${u.nome}?`,
    texto: 'A conta volta a entrar só com a senha e as sessões abertas caem. Peça para a pessoa configurar de novo assim que possível.',
    icone: '🔐', textoOk: 'Desligar', perigo: true,
    aoConfirmar: async () => {
      try {
        const r = await API.reset2fa('usuario', id);
        fechar('m-editar-usuario');
        toast('ok', r.mensagem);
        carregarUsuarios();
      } catch (e) { toast('erro', e.message); }
    }
  });
}

function excluirUsuario() {
  const id = v('eu-id').value;
  const u  = usuariosCache.find(x => x.id === id);
  if (!u) return;
  confirmarAcao({
    titulo: `Excluir ${u.nome}?`,
    texto: 'A conta some do sistema. Se a pessoa só saiu da empresa, prefira desmarcar "Conta ativa" — o histórico dela continua preservado.',
    icone: '🗑', textoOk: 'Excluir', perigo: true,
    aoConfirmar: async () => {
      try {
        await API.excluirUsuario(id);
        fechar('m-editar-usuario');
        toast('ok', 'Usuário removido.');
        carregarUsuarios();
      } catch (e) { toast('erro', e.message); }
    }
  });
}
function toggleSetorConvite() {
  document.getElementById('conv-setor-campo').style.display = v('conv-perfil').value === 'colaborador' ? '' : 'none';
}

function toggleConvite() {
  const bloco = document.getElementById('bloco-convite');
  bloco.style.display = bloco.style.display === 'none' ? '' : 'none';
}

async function gerarConvite() {
  const email  = v('conv-email').value.trim();
  const perfil = v('conv-perfil').value;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    toast('aviso', 'Informe um e-mail válido.');
    return;
  }
  const setor = perfil === 'colaborador' ? v('conv-setor').value : undefined;
  try {
    const r = await API.convidar(email, perfil, setor);
    S.linkConvite = r.link;
    document.getElementById('conv-res').innerHTML =
      `<strong>Link de convite (válido por 72h):</strong><br>${esc(r.link)}`;
    document.getElementById('conv-link').style.display = '';
    toast('ok', 'Convite gerado! Copie e envie para o usuário.');
  } catch (e) { toast('erro', e.message); }
}
function copiarConvite() {
  if (!S.linkConvite) return;
  copiarTexto(S.linkConvite, 'Link copiado!');
}
function abrirConvite() {
  if (!S.linkConvite) return;
  window.open(S.linkConvite, '_blank', 'noopener');
}

// ── MODAIS ────────────────────────────────────────────────
function abrirModal(id) { document.getElementById(id).style.display='flex'; document.body.style.overflow='hidden'; }
function fecharModal(id) { document.getElementById(id).style.display='none'; document.body.style.overflow=''; }
function fechar(id) { fecharModal(id); }
function fecharSe(e, id) { if(e.target.id===id) fecharModal(id); }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay').forEach(m => { if(m.style.display!=='none') fecharModal(m.id); });
  }
});

// ── TOASTS ────────────────────────────────────────────────
function toast(tipo, titulo, msg) {
  const c = document.getElementById('toasts');
  const icons = { ok:'✅', erro:'❌', aviso:'⚠️' };
  const el = document.createElement('div');
  el.className = `toast ${tipo==='ok'?'ok':tipo==='erro'?'erro':''}`;
  el.innerHTML = `<div>${icons[tipo]||'ℹ️'}</div><div class="toast-corpo"><div class="titulo">${esc(titulo)}</div>${msg?`<div class="msg">${esc(msg)}</div>`:''}</div>`;
  el.onclick = () => { el.classList.add('saindo'); setTimeout(()=>el.remove(),220); };
  c.appendChild(el);
  setTimeout(() => { el.classList.add('saindo'); setTimeout(()=>el.remove(),220); }, 4500);
}

// ── PAGINAÇÃO ─────────────────────────────────────────────
function renderPag(containerId, atual, total, fn) {
  const el = document.getElementById(containerId);
  if (!el || total <= 1) { if(el) el.innerHTML=''; return; }
  el.innerHTML = Array.from({length: Math.min(total, 8)}, (_,i) => i+1)
    .map(i => `<button class="${i===atual?'ativo':''}" onclick="${fn.name}(${i})">${i}</button>`).join('')
    + (total > 8 ? `<button onclick="${fn.name}(${total})">${total} →</button>` : '');
}

// ── DEBOUNCE ──────────────────────────────────────────────
function debounce(fn, ms) {
  let timer;
  return function(...args) { clearTimeout(timer); timer = setTimeout(() => fn.apply(this, args), ms); };
}

// Versão para usar direto no oninput do HTML. `debounce(fn,ms)()` criava uma
// closure nova a cada tecla, então o timer nunca era cancelado e a função
// disparava uma vez por caractere — o oposto de debounce. Aqui o timer fica
// guardado por função, então só a última tecla vale.
const _timersDebounce = new Map();
function adiar(fn, ms = 300) {
  const chave = fn.name || String(fn);
  clearTimeout(_timersDebounce.get(chave));
  _timersDebounce.set(chave, setTimeout(() => fn(), ms));
}

// ── HELPERS ───────────────────────────────────────────────
const v     = id => document.getElementById(id) || {value:'',innerHTML:''};
const esc   = s  => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const moeda = n  => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n||0);

// ── Fotos: encolher ANTES de subir ────────────────────────
// Todo comprovante vai para o banco como base64, e base64 é 33% maior que o
// arquivo. Uma foto de celular hoje sai com 4 MB — viram 5,5 MB de texto numa
// coluna do Postgres, por cupom de pedágio. Com algumas centenas de motoristas
// isso enche o banco em meses, deixa o backup lento e cobra banda do motorista
// que está subindo pelo 4G na rua.
//
// A conta é simples: um cupom fotografado continua perfeitamente legível a
// 1600px e qualidade 0,72 — e passa de ~4 MB para ~250 KB. Mesma informação,
// 15x menos peso. Quem decide isso é o navegador do motorista, então nada
// disso custa servidor.
const FOTO_LADO_MAX = 1600;
const FOTO_QUALIDADE = 0.72;
const MAX_ARQUIVO_BRUTO = 15 * 1024 * 1024;  // antes de encolher
const MAX_ARQUIVO_FINAL = 5 * 1024 * 1024;   // o que o servidor aceita

function tamanhoDeDataUrl(dataUrl) {
  const base64 = String(dataUrl).split(',')[1] || '';
  return Math.round(base64.length * 3 / 4);
}
const kb = b => b >= 1024 * 1024 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB';

// Nada de URL.createObjectURL aqui: a CSP do app permite imagem só de 'self'
// e data:, então um blob: era recusado pelo navegador, a imagem nunca
// carregava e a compressão caía calada no arquivo original — exatamente o
// contrário do que se queria. createImageBitmap lê o File direto, sem URL
// nenhuma; onde ele não existir, o data: URL passa pela CSP.
async function carregarImagem(arquivo) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(arquivo); } catch { /* cai no plano B */ }
  }
  const dataUrl = await lerComoDataUrl(arquivo);
  return new Promise(resolve => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

async function encolherImagem(arquivo) {
  try {
    const img = await carregarImagem(arquivo);
    if (!img) return null;
    const largura = img.width || img.naturalWidth;
    const altura  = img.height || img.naturalHeight;
    if (!largura || !altura) return null;

    const escala = Math.min(1, FOTO_LADO_MAX / Math.max(largura, altura));
    const c = document.createElement('canvas');
    c.width  = Math.round(largura * escala);
    c.height = Math.round(altura  * escala);
    const ctx = c.getContext('2d');
    // Fundo branco: PNG com transparência vira JPEG, e sem isso o
    // transparente sairia preto — cupom escaneado ficaria ilegível.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    if (img.close) img.close();          // libera o ImageBitmap
    return c.toDataURL('image/jpeg', FOTO_QUALIDADE);
  } catch { return null; }
}

const lerComoDataUrl = arquivo => new Promise((resolve, reject) => {
  const leitor = new FileReader();
  leitor.onload  = () => resolve(leitor.result);
  leitor.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
  leitor.readAsDataURL(arquivo);
});

// Devolve { dados, nome, bytes, encolhido } ou lança com a mensagem pronta
// para o toast. PDF e outros formatos passam direto — só imagem encolhe.
async function prepararArquivo(arquivo, { rotulo = 'Arquivo' } = {}) {
  if (arquivo.size > MAX_ARQUIVO_BRUTO) {
    throw new Error(`${rotulo} muito grande (${kb(arquivo.size)}). O limite é ${kb(MAX_ARQUIVO_BRUTO)}.`);
  }

  if (/^image\//i.test(arquivo.type)) {
    const menor = await encolherImagem(arquivo);
    // Só troca se realmente ficou menor: foto já pequena não precisa passar
    // por recompressão, que só tiraria qualidade à toa.
    if (menor && tamanhoDeDataUrl(menor) < arquivo.size) {
      return {
        dados: menor,
        nome: arquivo.name.replace(/\.[^.]+$/, '') + '.jpg',
        bytes: tamanhoDeDataUrl(menor),
        encolhido: { de: arquivo.size, para: tamanhoDeDataUrl(menor) },
      };
    }
  }

  if (arquivo.size > MAX_ARQUIVO_FINAL) {
    throw new Error(`${rotulo} muito grande (${kb(arquivo.size)}). O limite é ${kb(MAX_ARQUIVO_FINAL)} para este tipo de arquivo.`);
  }
  const dados = await lerComoDataUrl(arquivo);
  return { dados, nome: arquivo.name, bytes: arquivo.size, encolhido: null };
}

// O caminho comum dos seis campos de upload da tela: prepara, mostra o nome
// (e o quanto encolheu) e devolve os dados — ou avisa e limpa o campo.
async function receberArquivo(input, { rotulo = 'Arquivo', idNome, idDrop } = {}) {
  const arquivo = input.files[0];
  if (!arquivo) return null;
  try {
    const r = await prepararArquivo(arquivo, { rotulo });
    if (idNome) {
      const el = document.getElementById(idNome);
      if (el) el.textContent = r.encolhido
        ? `${arquivo.name} — ${kb(r.encolhido.de)} → ${kb(r.encolhido.para)}`
        : `${arquivo.name} — ${kb(r.bytes)}`;
    }
    if (idDrop) document.getElementById(idDrop)?.classList.add('preenchido');
    return r;
  } catch (e) {
    toast('erro', e.message);
    input.value = '';
    return null;
  }
}
// Corta a hora seja qual for o separador: DATE vem "2026-09-04", mas
// TIMESTAMPTZ::text vem "2026-09-04 15:43:03.97+00" (espaço, não "T") — e só
// separar por "T" produzia coisas como "04 15:43:03.97+00/09/2026" na tela.
const fData = d  => { if(!d) return '–'; const[y,m,dd]=String(d).slice(0,10).split('-'); return dd&&m&&y ? `${dd}/${m}/${y}` : '–'; };
const fDataH= d  => { if(!d) return '–'; return new Date(d).toLocaleString('pt-BR'); };
const fCpf  = c  => { if(!c) return ''; const s=String(c); if(s.includes('\u2022')) return s; const d=s.replace(/\D/g,''); return d.length===11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4') : s; };
// Formata só quando veio o número inteiro; se chegou mascarado, mostra como está.
const fTel  = t  => { if(!t) return ''; const s=String(t); if(s.includes('\u2022')) return s; const d=s.replace(/\D/g,'');
  if(d.length===11) return d.replace(/(\d{2})(\d{5})(\d{4})/,'($1) $2-$3');
  if(d.length===10) return d.replace(/(\d{2})(\d{4})(\d{4})/,'($1) $2-$3');
  return s; };

const lStatus = s => ({
  pendente:'Pendente', aprovado:'Aprovado', suspenso:'Suspenso', inativo:'Inativo',
  agendada:'Agendada', em_transito:'Em Trânsito', entregue:'Entregue', cancelada:'Cancelada',
  aberto:'Aberto', em_analise:'Em Análise', resolvido:'Resolvido',
  em_andamento:'Em Andamento', atingida:'Atingida', nao_atingida:'Não Atingida',
  pago:'Pago', pendente_b:'Pendente',
})[s] || s;

const lVei = t => ({caminhao:'🚛 Caminhão',carreta:'🚛 Carreta',bitruck:'🚛 Bitruck',van:'🚐 Van',utilitario:'🚙 Utilitário',outros:'Outros'})[t]||t;
const lCar = t => ({bau:'📦 Baú',sider:'Sider',grade_baixa:'Grade Baixa',frigorifico:'❄️ Frigorífico',graneleiro:'Graneleiro',porta_carro:'Porta-Carro',outros:'Outros'})[t]||t;

const alertaCnh = d => {
  if (!d) return '';
  const dias = Math.ceil((new Date(d) - new Date()) / 86400000);
  if (dias < 0)   return `<span class="tag verm">⚠️ CNH vencida</span>`;
  if (dias <= 30) return `<span class="tag lar">⚠️ CNH ${dias}d</span>`;
  return '';
};

const loading = () => `<div class="loading"><div class="loading-spin"></div>Carregando…</div>`;
const vazio   = (ic, msg) => `<div class="vazio"><div class="vazio-ic">${ic}</div><p>${msg}</p></div>`;

// ── ESCAPE / XSS ──────────────────────────────────────────
// `esc` já cuida do texto dentro de tags. Faltavam dois casos que continuavam
// abertos: URL vinda de dado (um href "javascript:..." executa ao clicar) e
// valor colocado dentro de uma string JS num onclick (um apóstrofo fecha a
// string e o resto vira código). Estes dois helpers fecham os dois.

// Só passam imagens embutidas, http(s) e caminhos do próprio site.
// javascript:, vbscript:, data:text/html e afins voltam vazios.
function urlSegura(u) {
  const s = String(u || '').trim();
  if (!s) return '';
  if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,[A-Za-z0-9+/=\s]+$/i.test(s)) return s;
  if (/^https?:\/\//i.test(s) || /^\/[^/]/.test(s)) return s.replace(/["'<>`\s]/g, '');
  return '';
}

// Escapa um valor que vai dentro de '...' num atributo onclick.
function jsStr(v) {
  return String(v || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '&quot;')
    .replace(/</g, '\\x3C')
    .replace(/>/g, '\\x3E')
    .replace(/&/g, '&amp;')
    .replace(/[\r\n]/g, '');
}

// Busca sem acento e sem pontuação: "jose" acha "José", "44465886802" acha o CPF formatado.
const normalizar = s => String(s || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().trim();

function casaBusca(m, termo) {
  if (!termo) return true;
  const digitos = termo.replace(/\D/g, '');
  if (digitos && digitos.length >= 3) {
    const alvo = String((m.cpf || '') + (m.telefone || '')).replace(/\D/g, '');
    if (alvo.includes(digitos)) return true;
  }
  return normalizar(m.nome).includes(termo);
}

// ── PENDÊNCIAS DO MOTORISTA (tags mostradas dentro do card) ──
// Vem prontas do backend: treinamento incompleto, fechamento aguardando
// aprovação e ocorrência/feedback ainda em aberto.
// Em que operação o motorista está — e, no First, de que hub ele sai.
// Last e First se pagam por contas diferentes, então quem vai analisar o
// fechamento precisa ver isso ANTES de abrir os itens.
function selosOperacao(m) {
  if (!m.operacao) return `<span class="tag verm">🏷️ Sem operação definida</span>`;
  const ehFirst = m.operacao_tipo === 'first';
  const selo = `<span class="tag ${ehFirst ? 'op-first' : 'op-last'}">${ehFirst ? '📦 First' : '🚚 Last'} · ${esc(m.operacao.replace(/^(Last|First)\s*-\s*/, ''))}</span>`;
  if (!ehFirst) return selo;
  return selo + (m.cod_hub
    ? `<span class="tag">📍 Hub ${esc(m.cod_hub)} · ${esc(m.hub_cidade)}/${esc(m.hub_uf)}</span>`
    : `<span class="tag verm">📍 Hub não definido</span>`);
}

function tagsPendencias(m) {
  const t = [];
  const total  = m.treino_total ?? 5;
  const vistos = m.treino_vistos ?? null;

  if (vistos !== null) {
    if (vistos === 0)          t.push(`<span class="tag verm">🎓 Treinamento não iniciado</span>`);
    else if (vistos < total)   t.push(`<span class="tag lar">🎓 Treinamento ${vistos}/${total}</span>`);
    else                       t.push(`<span class="tag lima">🎓 Treinamento OK</span>`);
  }
  if (m.pagamentos_pendentes > 0) {
    t.push(`<span class="tag lar">💰 ${m.pagamentos_pendentes} pagamento${m.pagamentos_pendentes > 1 ? 's' : ''} p/ aprovar</span>`);
  }
  if (m.feedbacks_abertos > 0) {
    t.push(`<span class="tag verm">💬 ${m.feedbacks_abertos} ocorrência${m.feedbacks_abertos > 1 ? 's' : ''} aberta${m.feedbacks_abertos > 1 ? 's' : ''}</span>`);
  }
  return t.join('');
}

// Senha inicial legível: fácil de ditar no WhatsApp e ainda assim aleatória.
function senhaAleatoria() {
  const palavras = ['Rota','Frota','Carga','Entrega','Trilha','Motor','Estrada','Pátio'];
  const p = palavras[Math.floor(Math.random() * palavras.length)];
  const n = Math.floor(1000 + Math.random() * 9000);
  return `${p}@${n}`;
}

async function copiarTexto(txt, msgOk = 'Copiado!') {
  try {
    await navigator.clipboard.writeText(txt);
    toast('ok', msgOk);
  } catch {
    // clipboard API bloqueada (http, permissão negada) — fallback no textarea
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('ok', msgOk); }
    catch { toast('aviso', 'Copie manualmente: ' + txt); }
    ta.remove();
  }
}

function mascaraCpf(el) {
  let s = el.value.replace(/\D/g,'').slice(0,11);
  s = s.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
  el.value = s;
}
function mascaraTel(el) {
  let s = el.value.replace(/\D/g,'').slice(0,11);
  el.value = s.length<=10 ? s.replace(/(\d{2})(\d{4})(\d{0,4})/,'($1) $2-$3') : s.replace(/(\d{2})(\d{5})(\d{0,4})/,'($1) $2-$3');
}
function limpar(ids) { ids.forEach(id => { const el=document.getElementById(id); if(el){el.value='';if(el.disabled)el.disabled=false;} }); }

// Shake animation
const sty = document.createElement('style');
sty.textContent = '@keyframes shake{0%,100%{transform:none}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}';
document.head.appendChild(sty);

// ── OPERAÇÃO / DIÁRIAS ────────────────────────────────────
// ── FAQ / DÚVIDAS ─────────────────────────────────────────
async function enviarDuvida() {
  const msg = document.getElementById('faq-duvida')?.value.trim();
  const res = document.getElementById('faq-res');
  if (!msg || msg.length < 5) {
    res.className = 'alerta aviso'; res.textContent = 'Digite sua dúvida antes de enviar.'; res.style.display = '';
    return;
  }
  try {
    const id_motorista = S.user?.perfil === 'motorista' ? S.user.id : null;
    await API.criarFb({ id_motorista, tipo: 'sugestao', mensagem: `❓ DÚVIDA: ${msg}` });
    res.className = 'alerta ok'; res.textContent = '✅ Dúvida enviada! Nossa equipe vai responder em breve.';
    res.style.display = '';
    document.getElementById('faq-duvida').value = '';
  } catch (e) {
    res.className = 'alerta erro'; res.textContent = '❌ ' + e.message; res.style.display = '';
  }
}

// ── LOGIN / ESQUECI SENHA — navegação ─────────────────────
function mostrarEsqueciSenha() {
  document.getElementById('pg-login').style.display = 'none';
  document.getElementById('pg-esqueci-senha').style.display = '';
  document.getElementById('es-erro').style.display = 'none';
  document.getElementById('es-ok').style.display = 'none';
}
function voltarParaLogin() {
  document.getElementById('pg-esqueci-senha').style.display = 'none';
  document.getElementById('pg-2fa').style.display = 'none';
  document.getElementById('pg-login').style.display = '';
  S.tokenParcial = null;
}

// ══ VERIFICAÇÃO EM DUAS ETAPAS — no login ═════════════════
function mostrarTela2fa(tokenParcial, nome, dias) {
  S.tokenParcial = tokenParcial;
  document.getElementById('pg-login').style.display = 'none';
  document.getElementById('pg-2fa').style.display = '';
  document.getElementById('v2-lembrar').checked = true;
  document.getElementById('v2-lembrar-prazo').textContent = dias ? `(por ${dias} dias)` : '';
  document.getElementById('v2-sub').textContent =
    `Olá, ${nome ? nome.split(' ')[0] : ''} — digite o código de 6 dígitos do seu app autenticador`;
  const campo = document.getElementById('v2-codigo');
  campo.value = '';
  setTimeout(() => campo.focus(), 100);
  campo.onkeydown = e => { if (e.key === 'Enter') confirmar2fa(); };
}

// Envia sozinho ao completar 6 dígitos — quem digita código não quer clicar
// num botão depois. Código de recuperação tem letras e hífen, aí espera o clique.
function aoDigitarCodigo2fa(el) {
  const so = el.value.replace(/[^0-9A-Za-z-]/g, '').toUpperCase();
  el.value = so;
  if (/^\d{6}$/.test(so)) confirmar2fa();
}

async function confirmar2fa() {
  const erroEl = document.getElementById('v2-erro');
  const btn = document.getElementById('v2-btn'), txt = document.getElementById('v2-txt'), spin = document.getElementById('v2-spin');
  const codigo = v('v2-codigo').value.trim();
  if (!codigo) return;

  erroEl.style.display = 'none';
  btn.disabled = true; txt.style.display = 'none'; spin.style.display = 'block';
  const lembrar = document.getElementById('v2-lembrar').checked;
  try {
    const { token, usuario, dispositivo } = await API.login2fa(S.tokenParcial, codigo, lembrar);
    API.setToken(token); API.setUser(usuario);

    // Token do aparelho: é ele que faz o código não ser pedido de novo neste
    // navegador. Vale enquanto o IP também continuar o mesmo.
    if (dispositivo?.token) API.setDispositivo(dispositivo.token);

    S.user = usuario; S.tokenParcial = null;
    document.getElementById('pg-2fa').style.display = 'none';
    toast('ok', `Bem-vindo, ${usuario.nome}!`);
    mostrarApp();
  } catch (e) {
    erroEl.textContent = '❌ ' + e.message;
    erroEl.style.display = '';
    v('v2-codigo').value = '';
    v('v2-codigo').focus();
  } finally {
    btn.disabled = false; txt.style.display = ''; spin.style.display = 'none';
  }
}

// ── CEP — máscara e autopreenchimento (ViaCEP) ────────────
function mascaraCep(el) {
  let s = el.value.replace(/\D/g, '').slice(0, 8);
  el.value = s.length > 5 ? s.replace(/(\d{5})(\d{0,3})/, '$1-$2') : s;
}

// A consulta vai pelo nosso próprio servidor (/api/cep/…), não direto do
// navegador para o ViaCEP: o IP de quem usa não vaza para terceiro e a
// resposta chega já limpa e padronizada.
async function buscarCep(cepRaw) {
  const cep = (cepRaw || '').replace(/\D/g, '');
  if (cep.length !== 8) return null;
  try { return await API.cep(cep); } catch { return null; }
}

async function autofillCepConfig() {
  const data = await buscarCep(document.getElementById('cf-cep').value);
  if (!data) return;
  if (data.endereco) document.getElementById('cf-endereco').value = data.endereco;
  if (!document.getElementById('cf-cidade').value && data.cidade) {
    document.getElementById('cf-cidade').value = `${data.cidade} - ${data.uf}`;
  }
}

// ── ESQUECI MINHA SENHA (motorista: CPF + telefone) ───────
async function redefinirSenha() {
  const erroEl = document.getElementById('es-erro');
  const okEl   = document.getElementById('es-ok');
  const btn    = document.getElementById('es-btn');
  const txt    = document.getElementById('es-txt');
  const spin   = document.getElementById('es-spin');
  erroEl.style.display = 'none';
  okEl.style.display   = 'none';

  const cpf     = v('es-cpf').value.trim();
  const tel     = v('es-tel').value.trim();
  const senha   = v('es-senha').value;
  const senha2  = v('es-senha2').value;

  if (!cpf || !tel || !senha || !senha2) {
    erroEl.textContent = 'Preencha todos os campos.';
    erroEl.style.display = '';
    return;
  }
  if (senha.length < 8) {
    erroEl.textContent = 'A nova senha deve ter no mínimo 8 caracteres.';
    erroEl.style.display = '';
    return;
  }
  if (senha !== senha2) {
    erroEl.textContent = 'As senhas não conferem.';
    erroEl.style.display = '';
    return;
  }

  btn.disabled = true; txt.style.display = 'none'; spin.style.display = 'block';
  try {
    await API.esqueciSenha({ cpf, telefone: tel, senha_nova: senha });
    okEl.textContent = '✅ Senha redefinida! Você já pode entrar.';
    okEl.style.display = '';
    setTimeout(() => {
      voltarParaLogin();
      document.getElementById('l-email').value = cpf;
      document.getElementById('l-senha').focus();
    }, 1200);
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  } finally {
    btn.disabled = false; txt.style.display = ''; spin.style.display = 'none';
  }
}

// ── CONFIGURAÇÕES (motorista edita os próprios dados) ─────
async function carregarConfigMot() {
  carregarBloco2fa();
  carregarDispositivos();
  document.getElementById('cf-erro').style.display = 'none';
  document.getElementById('cf-ok').style.display    = 'none';
  try {
    const m = await API.motorista(S.user.id);
    v('cf-cep').value      = m.cep || '';
    v('cf-cidade').value   = m.cidade_base || '';
    v('cf-endereco').value = m.endereco || '';
    v('cf-tel').value      = m.telefone || '';
    v('cf-email').value    = m.email || '';
    v('cf-cnh').value      = m.numero_cnh || '';
    v('cf-cnh-cat').value  = m.categoria_cnh || 'C';
    v('cf-cnh-val').value  = m.validade_cnh ? m.validade_cnh.split('T')[0] : '';
    v('cf-tox').value      = m.validade_toxicologico ? m.validade_toxicologico.split('T')[0] : '';

    v('cf-pref-pgto').value = m.preferencia_pagamento || 'quinzenal';
    mostrarExplicacaoPgto();

    v('cf-esporadico').checked = m.tipo_motorista === 'esporadico';
    v('cf-dias-esp').value = m.dias_esporadico || '';
    v('cf-obs-esp').value  = m.obs_esporadico || '';
    toggleCampoEsporadico();
    const respAdminEl = document.getElementById('resposta-admin-esp');
    if (m.obs_admin_esporadico) {
      respAdminEl.innerHTML = `<div class="alerta ok"><strong>Resposta do administrador:</strong> ${esc(m.obs_admin_esporadico)}</div>`;
      respAdminEl.style.display = '';
    } else {
      respAdminEl.style.display = 'none';
    }

    const veicDiv  = document.getElementById('cf-veiculo-existente');
    if (m.veiculos && m.veiculos.length) {
      veicDiv.innerHTML = m.veiculos.map(v2 => `
        <div class="card" style="margin-bottom:10px">
          <div class="card-h"><div class="card-nome">🚛 ${esc(v2.placa)} – ${esc(v2.modelo)}</div></div>
          <div class="card-meta"><span class="tag">${lVei(v2.tipo_veiculo)}</span>${v2.ano ? `<span class="tag">${v2.ano}</span>` : ''}</div>
        </div>`).join('');
    } else {
      veicDiv.innerHTML = '<p style="font-size:13px;color:var(--txt-sec);margin-bottom:10px">Nenhum veículo cadastrado ainda.</p>';
    }
  } catch (e) {
    document.getElementById('cf-erro').textContent = e.message;
    document.getElementById('cf-erro').style.display = '';
  }
}

function mostrarExplicacaoPgto() {
  const el = document.getElementById('pref-pgto-explicacao');
  if (v('cf-pref-pgto').value === 'semanal') {
    el.innerHTML = '<strong>Semanal:</strong> você recebe até <strong>80%</strong> do valor da semana trabalhada, sempre numa <strong>quinta ou sexta-feira</strong>. Só precisa solicitar uma vez — depois disso, o adiantamento cai automaticamente toda semana. Os <strong>20%</strong> restantes ficam para o fechamento quinzenal (dia 5 ou 20).';
  } else {
    el.innerHTML = '<strong>Quinzenal:</strong> você recebe o valor total nos dias <strong>5 ou 20</strong> do mês seguinte, conforme o período das rotas. Como o ciclo começa a contar a partir do seu primeiro fechamento, o <strong>primeiro pagamento pode demorar até 30 dias</strong>.';
  }
}

function toggleCampoEsporadico() {
  document.getElementById('campo-dias-esporadico').style.display = v('cf-esporadico').checked ? '' : 'none';
}

async function salvarConfigMot() {
  const erroEl = document.getElementById('cf-erro');
  const okEl   = document.getElementById('cf-ok');
  erroEl.style.display = 'none';
  okEl.style.display   = 'none';

  // Confere antes de mandar: o motorista descobre o erro no campo, não numa
  // mensagem genérica depois que a tela já rolou.
  for (const [campo, tipo] of [['cf-tel','telefone'], ['cf-email','email'], ['cf-cnh','cnh']]) {
    const el = document.getElementById(campo);
    if (el && el.value.trim() && !validarCampo(el, tipo)) {
      erroEl.textContent = VALIDADORES[tipo].erro;
      erroEl.style.display = '';
      el.focus();
      return;
    }
  }

  try {
    await API.atualizarMot(S.user.id, {
      telefone:    v('cf-tel').value.trim(),
      email:       v('cf-email').value.trim()    || undefined,
      cidade_base: v('cf-cidade').value.trim(),
      cep:         v('cf-cep').value.trim()       || undefined,
      endereco:    v('cf-endereco').value.trim()  || undefined,
      preferencia_pagamento: v('cf-pref-pgto').value,
      tipo_motorista: v('cf-esporadico').checked ? 'esporadico' : 'regular',
      dias_esporadico: v('cf-esporadico').checked ? (v('cf-dias-esp').value.trim() || undefined) : '',
      obs_esporadico:  v('cf-esporadico').checked ? (v('cf-obs-esp').value.trim() || undefined) : '',
    });
    const cnh = v('cf-cnh').value.trim();
    const cnhVal = v('cf-cnh-val').value;
    if (cnh && !cnhVal) {
      erroEl.textContent = 'Informe também a validade da CNH.';
      erroEl.style.display = '';
      document.getElementById('cf-cnh-val').focus();
      return;
    }
    if (cnh && cnhVal) {
      await API.docsMot(S.user.id, {
        numero_cnh: cnh,
        categoria_cnh: v('cf-cnh-cat').value,
        validade_cnh: cnhVal,
        validade_toxicologico: v('cf-tox').value || undefined,
      });
    }
    S.user.nome && (document.getElementById('topbar-nome').textContent = S.user.nome);
    okEl.textContent = '✅ Dados atualizados!';
    okEl.style.display = '';
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

async function salvarVeiculoConfig() {
  const erroEl = document.getElementById('cf-erro');
  const okEl   = document.getElementById('cf-ok');
  erroEl.style.display = 'none';
  okEl.style.display   = 'none';
  const placa = v('cf-placa').value.trim();
  const modelo = v('cf-modelo').value.trim();
  const tipo_veiculo = v('cf-tipo-veiculo').value;
  if (!placa || !modelo || !tipo_veiculo) {
    erroEl.textContent = 'Preencha placa, modelo e tipo.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.criarVei({ id_motorista: S.user.id, placa, modelo, ano: v('cf-ano').value || undefined, tipo_veiculo });
    okEl.textContent = '✅ Veículo cadastrado! Pode adicionar outro se tiver mais um.';
    okEl.style.display = '';
    limpar(['cf-placa','cf-modelo','cf-ano']);
    carregarConfigMot();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

// ── MINHA OPERAÇÃO (dinâmica — Last / First / XD) ─────────
async function carregarMinhaOperacao() {
  const el = document.getElementById('op-conteudo');
  el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    const op = await API.minhaOperacao();
    if (!op) {
      document.getElementById('op-titulo').textContent = '🚛 Minha Operação';
      el.innerHTML = '<div class="alerta erro">Você ainda não foi vinculado a uma operação. Fale com o administrador.</div>';
      return;
    }
    const ehFirst = (op.tipo || 'last') === 'first';
    document.getElementById('op-titulo').textContent =
      `${ehFirst ? '🥇' : '🚚'} Minha Operação – ${esc(op.nome)}`;

    S.minhaOperacao = op;
    el.innerHTML = ehFirst ? montarOperacaoFirst(op) : montarOperacaoLast(op);
    if (ehFirst) atualizarCalcFirst(); else atualizarCalcOperacao();
  } catch (e) {
    el.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

// ── Last: rota fixa, fixo mensal + diária por perfil de veículo ──
function montarOperacaoLast(op) {
  const linhasValores = (op.valores || []).map(vl => `
    <tr style="border-bottom:1px solid var(--border)">
      <td style="padding:10px">🚐 ${esc(vl.perfil_veiculo)}</td>
      <td style="padding:10px;text-align:right;color:var(--verde-txt);font-weight:700">${vl.valor_fixo_mensal ? moeda(vl.valor_fixo_mensal) : '–'}</td>
      <td style="padding:10px;text-align:right">${moeda(vl.valor_diaria)}</td>
    </tr>`).join('');

  return `
    ${blocoComoFunciona(op)}
    <div class="bloco">
      <div class="bloco-titulo">💰 Remuneração por Perfil</div>
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead><tr style="background:var(--surface);color:var(--verde-txt)">
            <th style="padding:10px;text-align:left;border-bottom:1px solid var(--border)">Veículo</th>
            <th style="padding:10px;text-align:right;border-bottom:1px solid var(--border)">Fixo Mensal</th>
            <th style="padding:10px;text-align:right;border-bottom:1px solid var(--border)">Valor Diária</th>
          </tr></thead>
          <tbody>${linhasValores || '<tr><td colspan="3" style="padding:14px;text-align:center;color:var(--txt-sec)">Nenhum valor cadastrado ainda.</td></tr>'}</tbody>
        </table>
      </div>
    </div>
    <div class="bloco">
      <div class="bloco-titulo">🧮 Calculadora Rápida</div>
      <p style="font-size:12.5px;color:var(--txt-sec);margin-bottom:12px">Estimativa rápida do seu ganho. O fechamento oficial é montado pelo financeiro e chega em <strong>Meu Faturamento</strong>.</p>
      <div class="grid-2">
        <div class="campo"><label>Perfil do veículo</label>
          <select id="calcop-perfil" onchange="atualizarCalcOperacao()">
            ${(op.valores || []).map(vl => `<option value="${vl.valor_diaria}">${esc(vl.perfil_veiculo)} — ${moeda(vl.valor_diaria)}/dia</option>`).join('') || '<option value="0">Nenhum valor cadastrado</option>'}
          </select>
        </div>
        <div class="campo"><label>Dias trabalhados</label><input type="number" id="calcop-dias" min="0" placeholder="0" oninput="atualizarCalcOperacao()"></div>
      </div>
      <div class="grid-2">
        <div class="campo"><label>Pedágio total no período (R$)</label><input type="number" id="calcop-pedagio" min="0" step="0.01" placeholder="0,00" oninput="atualizarCalcOperacao()"></div>
        <div class="campo"><label>Você é</label>
          <select id="calcop-pessoa" onchange="atualizarCalcOperacao()">
            <option value="pj">Pessoa Jurídica (sem desconto)</option>
            <option value="pf">Pessoa Física (desconto ~3% SEST/SENAT)</option>
          </select>
        </div>
      </div>
      ${caixasResultado('calcop')}
    </div>
    ${blocoRegras(op)}`;
}

// ── First: coleta paga por tabela de frete, por faixa de KM ──
// Aqui não existe diária nem fixo mensal. Mostrar "remuneração por perfil"
// nesta tela foi o que fez o motorista que migrou continuar vendo a régua do
// Last: os números eram do Last e não valiam nada para ele.
function montarOperacaoFirst(op) {
  const perfis = op.perfis || [];
  const tabelaNome = op.tabela_frete === 'mg' ? 'Minas Gerais' : 'Demais regiões';
  const hub = op.hub;
  const kmMax = op.km_maximo || 1500;

  return `
    <div class="bloco" style="border-left:3px solid var(--brand-green)">
      <div class="bloco-titulo">📍 Seus dados na operação</div>
      <div class="op-base">
        <div class="op-base-item">
          <div class="op-base-r">Hub de saída</div>
          <div class="op-base-v">${hub ? `${esc(hub.cod_hub)} · ${esc(hub.cidade_hub)}/${esc(hub.uf)}` : 'Ainda não definido'}</div>
        </div>
        <div class="op-base-item">
          <div class="op-base-r">Tabela de frete</div>
          <div class="op-base-v">${esc(tabelaNome)}</div>
        </div>
        <div class="op-base-item">
          <div class="op-base-r">Forma de pagamento</div>
          <div class="op-base-v">Frete por faixa de KM</div>
        </div>
        <div class="op-base-item">
          <div class="op-base-r">Teto da tabela</div>
          <div class="op-base-v">${kmMax} km rodados</div>
        </div>
      </div>
      ${hub ? '' : `<div class="alerta aviso" style="margin-top:12px">Seu hub ainda não foi definido. Enquanto isso a tabela usada é a das demais regiões — fale com a operação para confirmar.</div>`}
    </div>

    <div class="bloco" style="border-left:3px solid var(--brand-green)">
      <div class="bloco-titulo">💰 Como o seu frete é calculado</div>
      <div class="first-passos">
        <div class="first-passo"><span class="first-passo-n">1</span><div>Mede-se a distância do <strong>1º cliente até o CD</strong>.</div></div>
        <div class="first-passo"><span class="first-passo-n">2</span><div>Esse KM é <strong>dobrado</strong> — conta ida <em>e</em> volta. 100 km de ida = 200 km rodados.</div></div>
        <div class="first-passo"><span class="first-passo-n">3</span><div>O total cai numa <strong>faixa de KM</strong> e cruza com o <strong>perfil do seu veículo</strong> na tabela.</div></div>
        <div class="first-passo"><span class="first-passo-n">4</span><div>O valor da tabela é o frete da coleta. Pedágio é pago à parte.</div></div>
      </div>
      <div class="card-acoes" style="margin-top:14px">
        <button class="btn primario sm" onclick="abrirTabelaFrete('${op.tabela_frete === 'mg' ? 'mg' : 'geral'}')">📊 Ver a minha tabela (${esc(tabelaNome)})</button>
        <button class="btn ghost sm" onclick="abrirTabelaFrete('${op.tabela_frete === 'mg' ? 'geral' : 'mg'}')">📊 Ver a outra tabela</button>
        <button class="btn ghost sm" onclick="abrirRegioesFirst()">📍 Regiões atendidas${op.total_hubs ? ` (${op.total_hubs})` : ''}</button>
      </div>
    </div>

    <div class="bloco">
      <div class="bloco-titulo">🧮 Calculadora do Frete</div>
      <p style="font-size:12.5px;color:var(--txt-sec);margin-bottom:12px">Digite o KM só da <strong>ida</strong> — o sistema dobra sozinho. É uma estimativa: o fechamento oficial é montado pelo financeiro e chega em <strong>Meu Faturamento</strong>.</p>
      <div class="grid-2">
        <div class="campo"><label>Perfil do veículo</label>
          <select id="calcf-perfil" onchange="atualizarCalcFirst()">
            ${perfis.length
              ? perfis.map(p => `<option value="${esc(p)}"${p === op.perfil_sugerido ? ' selected' : ''}>${esc(p)}</option>`).join('')
              : '<option value="">Tabela de frete não carregada</option>'}
          </select>
        </div>
        <div class="campo"><label>KM do 1º cliente até o CD (só ida)</label>
          <input type="number" id="calcf-km" min="0" step="0.1" placeholder="0" oninput="atualizarCalcFirst()">
        </div>
      </div>
      <div class="grid-2">
        <div class="campo"><label>Quantas coletas nesse trajeto</label>
          <input type="number" id="calcf-qtd" min="1" step="1" value="1" placeholder="1" oninput="atualizarCalcFirst()">
        </div>
        <div class="campo"><label>Pedágio no período (R$)</label>
          <input type="number" id="calcf-pedagio" min="0" step="0.01" placeholder="0,00" oninput="atualizarCalcFirst()">
        </div>
      </div>
      <div class="campo"><label>Você é</label>
        <select id="calcf-pessoa" onchange="atualizarCalcFirst()">
          <option value="pj">Pessoa Jurídica (sem desconto)</option>
          <option value="pf">Pessoa Física (desconto ~3% SEST/SENAT)</option>
        </select>
      </div>
      <div id="calcf-faixa" class="frete-previa" style="display:none"></div>
      ${caixasResultado('calcf')}
    </div>

    ${blocoComoFunciona(op)}
    ${blocoRegras(op)}`;
}

function blocoComoFunciona(op) {
  return `
    <div class="bloco" style="border-left:3px solid var(--lima)">
      <div class="bloco-titulo">📋 Como Funciona</div>
      <div style="display:grid;gap:10px;font-size:14px;color:var(--txt-sec)">
        <div>📍 <strong style="color:var(--txt)">Local:</strong> ${esc(op.local || '—')}</div>
        <div>📅 <strong style="color:var(--txt)">Escala:</strong> ${esc(op.escala || '—')}</div>
        <div>🌅 <strong style="color:var(--txt)">Manhã:</strong> ${esc(op.horario_manha || '—')}</div>
        <div>🌆 <strong style="color:var(--txt)">Tarde:</strong> ${esc(op.horario_tarde || '—')}</div>
        <div>⚠️ <strong style="color:var(--txt)">SLA mínimo:</strong> ${esc(op.sla_minimo || '—')}</div>
      </div>
    </div>`;
}

function blocoRegras(op) {
  return `
    <div class="bloco">
      <div class="bloco-titulo">⚠️ Regras Importantes</div>
      <div style="font-size:13px;color:var(--txt-sec);white-space:pre-line">${esc(op.regras || 'Nenhuma regra cadastrada ainda.')}</div>
    </div>`;
}

function caixasResultado(pref) {
  return `
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:6px">
      <div style="background:var(--surface);border-radius:var(--rs);padding:12px;text-align:center">
        <div style="font-size:11px;color:var(--txt-sec);text-transform:uppercase;letter-spacing:.04em;font-weight:600">Bruto</div>
        <div id="${pref}-bruto" style="font-size:17px;font-weight:800;color:var(--txt)">R$ 0,00</div>
      </div>
      <div style="background:var(--surface);border-radius:var(--rs);padding:12px;text-align:center">
        <div style="font-size:11px;color:var(--txt-sec);text-transform:uppercase;letter-spacing:.04em;font-weight:600">Desconto</div>
        <div id="${pref}-desconto" style="font-size:17px;font-weight:800;color:var(--verm-txt)">R$ 0,00</div>
      </div>
      <div style="background:var(--verde-dim);border-radius:var(--rs);padding:12px;text-align:center">
        <div style="font-size:11px;color:var(--verde-txt);text-transform:uppercase;letter-spacing:.04em;font-weight:700">Líquido</div>
        <div id="${pref}-liquido" style="font-size:19px;font-weight:800;color:var(--verde-txt)">R$ 0,00</div>
      </div>
    </div>`;
}

function atualizarCalcOperacao() {
  const diaria  = parseFloat(document.getElementById('calcop-perfil')?.value) || 0;
  const dias    = parseFloat(document.getElementById('calcop-dias')?.value) || 0;
  const pedagio = parseFloat(document.getElementById('calcop-pedagio')?.value) || 0;
  const pessoa  = document.getElementById('calcop-pessoa')?.value || 'pj';

  const bruto    = (diaria * dias) + pedagio;
  const desconto = pessoa === 'pf' ? bruto * 0.03 : 0;
  const liquido  = bruto - desconto;

  document.getElementById('calcop-bruto').textContent    = moeda(bruto);
  document.getElementById('calcop-desconto').textContent = moeda(desconto);
  document.getElementById('calcop-liquido').textContent  = moeda(liquido);
}

// Calculadora do First: a mesma conta que o backend faz, feita na tela para
// o motorista conferir antes de o fechamento chegar. A tabela já veio junto
// com a operação, então não precisa ir ao servidor a cada tecla.
function atualizarCalcFirst() {
  const caixaFaixa = document.getElementById('calcf-faixa');
  if (!caixaFaixa) return;

  const op      = S.minhaOperacao || {};
  const perfil  = document.getElementById('calcf-perfil')?.value || '';
  const kmIda   = parseFloat(document.getElementById('calcf-km')?.value) || 0;
  const qtd     = Math.max(1, parseInt(document.getElementById('calcf-qtd')?.value, 10) || 1);
  const pedagio = parseFloat(document.getElementById('calcf-pedagio')?.value) || 0;
  const pessoa  = document.getElementById('calcf-pessoa')?.value || 'pj';
  const kmMax   = op.km_maximo || 1500;
  const kmTotal = Math.round(kmIda * 2 * 100) / 100;

  let frete = 0;
  if (!kmIda) {
    caixaFaixa.style.display = 'none';
  } else if (kmTotal > kmMax) {
    caixaFaixa.className = 'frete-previa erro';
    caixaFaixa.style.display = '';
    caixaFaixa.innerHTML = `<strong>${fNum(kmTotal)} km rodados</strong> — a tabela vai até ${kmMax} km.
      Rota acima disso é exceção: fale com a operação antes de rodar.`;
  } else {
    const linha = (op.frete || []).find(l =>
      l.perfil === perfil && kmTotal >= l.km_min && kmTotal <= l.km_max);
    if (!linha) {
      caixaFaixa.className = 'frete-previa erro';
      caixaFaixa.style.display = '';
      caixaFaixa.innerHTML = `Não encontrei a faixa de <strong>${fNum(kmTotal)} km</strong> para o perfil <strong>${esc(perfil || '—')}</strong>.`;
    } else {
      frete = Number(linha.valor) * qtd;
      const p4 = n => String(n).padStart(4, '0');
      caixaFaixa.className = 'frete-previa';
      caixaFaixa.style.display = '';
      caixaFaixa.innerHTML = `
        <div class="frete-previa-linha"><span>Ida</span><strong>${fNum(kmIda)} km</strong></div>
        <div class="frete-previa-linha"><span>Ida + volta</span><strong>${fNum(kmTotal)} km</strong></div>
        <div class="frete-previa-linha"><span>Faixa da tabela</span><strong>${p4(linha.km_min)}-${p4(linha.km_max)}</strong></div>
        <div class="frete-previa-linha"><span>Frete por coleta (${esc(perfil)})</span><strong>${moeda(linha.valor)}</strong></div>
        ${qtd > 1 ? `<div class="frete-previa-linha"><span>× ${qtd} coletas</span><strong>${moeda(frete)}</strong></div>` : ''}`;
    }
  }

  const bruto    = frete + pedagio;
  const desconto = pessoa === 'pf' ? bruto * 0.03 : 0;
  document.getElementById('calcf-bruto').textContent    = moeda(bruto);
  document.getElementById('calcf-desconto').textContent = moeda(desconto);
  document.getElementById('calcf-liquido').textContent  = moeda(bruto - desconto);
}

const fNum = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
// ── FATURAMENTO ────────────────────────────────────────────
// O fluxo virou de lado: quem monta o fechamento agora é o financeiro. O
// motorista RECEBE, confere linha a linha e, se discordar, devolve com o valor
// que acha correto e o porquê — o "Controle de Ajustes".

const lFechStatus = s => ({
  rascunho:   'Montando',
  enviado:    'Aguardando sua conferência',
  contestado: 'Contestado',
  em_analise: 'Em análise',
  conferido:  'Conferido',
  aprovado:   'Aprovado',
  reprovado:  'Reprovado',
  pago:       'Pago',
}[s] || s);

// Rótulo curto, para caber no card do financeiro.
const lFechStatusCurto = s => ({
  rascunho:   'Rascunho',
  enviado:    'Enviado',
  contestado: 'Contestado',
  em_analise: 'Em análise',
  conferido:  'Conferido',
  aprovado:   'Aprovado',
  reprovado:  'Reprovado',
  pago:       'Pago',
}[s] || s);

const CAMPOS_AJUSTE = [
  { chave: 'frete',       rotulo: 'FRETE',            coluna: 'valor_frete',       dinheiro: true },
  { chave: 'qt_paradas',  rotulo: 'QT PARADAS',       coluna: 'qt_paradas',        dinheiro: false },
  { chave: 'dom_feriado', rotulo: 'TEVE DOM/FERIADO?', coluna: 'valor_dom_feriado', dinheiro: true },
  { chave: 'pedagio',     rotulo: 'PEDÁGIO',          coluna: 'valor_pedagio',     dinheiro: true },
  { chave: 'ajudante',    rotulo: 'TEVE AJUDANTE?',   coluna: 'valor_ajudante',    dinheiro: true },
];

// Mostra, dentro do card do item, a conta que gerou o valor no First.
function tagsItemFirst(it) {
  if (!it.km_total) return '';
  return [
    `<span class="tag">🛣️ ${Number(it.km_total).toLocaleString('pt-BR')} km (ida+volta)</span>`,
    it.faixa_km ? `<span class="tag">📊 Faixa ${esc(it.faixa_km)}</span>` : '',
    it.perfil_veiculo ? `<span class="tag">🚚 ${esc(it.perfil_veiculo)}</span>` : '',
    it.pontos_coleta != null ? `<span class="tag">📍 ${it.pontos_coleta} ponto(s)</span>` : '',
  ].filter(Boolean).join('');
}

// ══════════════════════════════════════════════════════════
//  LADO DO MOTORISTA — Meu Faturamento
// ══════════════════════════════════════════════════════════
let fechamentoAbertoId = null;

async function carregarMeuFaturamento() {
  const lista = document.getElementById('lista-meu-fat');
  if (!lista) return;
  lista.innerHTML = loading();
  pStart();
  try {
    const fechs = await API.meusFechamentos();
    S.meusFechamentos = fechs;

    const aguardando = fechs.filter(f => f.status === 'enviado').length;
    const aviso = document.getElementById('meu-fat-aviso');
    if (aviso) {
      aviso.style.display = aguardando ? '' : 'none';
      aviso.innerHTML = aguardando
        ? `📥 Você tem <strong>${aguardando} fechamento(s)</strong> aguardando a sua conferência.
           Abra, confira as rotas e confirme — ou aponte o que está diferente.`
        : '';
    }

    if (!fechs.length) {
      lista.innerHTML = vazio('🧾', 'Nenhum fechamento recebido ainda.<br>Quando o financeiro enviar, aparece aqui.');
    } else {
      lista.innerHTML = fechs.map(f => `
        <div class="card ${f.status}" style="cursor:pointer" onclick="abrirMeuFechamento('${jsStr(f.id)}')">
          <div class="card-h">
            <div>
              <div class="card-nome">🧾 ${esc(f.quinzena || f.mes_ref)}</div>
              <div class="card-sub">${f.periodo_inicio ? fData(f.periodo_inicio) + ' a ' + fData(f.periodo_fim) : 'período não informado'} · ${f.qtd_itens} rota(s)</div>
            </div>
            <div style="text-align:right">
              <div style="font-size:17px;font-weight:800;color:var(--verde-txt)">${moeda(f.valor_total)}</div>
              <span class="badge ${f.status}">${lFechStatus(f.status)}</span>
            </div>
          </div>
          <div class="card-meta">
            ${f.status === 'enviado' ? '<span class="tag lar">⏳ Aguardando você conferir</span>' : ''}
            ${f.ajustes_abertos > 0 ? `<span class="tag verm">⚖️ ${f.ajustes_abertos} ajuste(s) em aberto</span>` : ''}
            ${f.pago_em ? `<span class="tag lima">💰 Pago em ${fData(f.pago_em)}</span>` : ''}
            ${f.enviado_em ? `<span class="tag">📤 Recebido em ${fData(f.enviado_em)}</span>` : ''}
          </div>
        </div>`).join('');
    }

    await carregarMeusDescontos();
    carregarEspelhos();
  } catch (e) {
    lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  } finally { pEnd(); }
}

// ── O detalhe que o motorista confere ──
async function abrirMeuFechamento(id) {
  pStart();
  try {
    const f = await API.fechamento(id);
    fechamentoAbertoId = id;
    S.fechamentoAberto = f;
    document.getElementById('mfat-titulo').innerHTML =
      `Fechamento <span>${esc(f.quinzena || f.mes_ref)}</span>`;
    document.getElementById('mfat-corpo').innerHTML = corpoDoFechamentoMotorista(f);

    const acoes = document.getElementById('mfat-acoes');
    if (f.status === 'enviado' || f.status === 'em_analise') {
      acoes.innerHTML = `
        <button class="btn ghost" onclick="fechar('m-meu-fech')">Fechar</button>
        <button class="btn outline" onclick="abrirControleAjustes()">⚖️ Tenho uma divergência</button>
        <button class="btn primario" onclick="confirmarConferencia()">✅ Está tudo certo</button>`;
    } else {
      acoes.innerHTML = `<button class="btn primario" onclick="fechar('m-meu-fech')">Fechar</button>`;
    }
    abrirModal('m-meu-fech');
  } catch (e) { toast('erro', e.message); }
  finally { pEnd(); }
}

function corpoDoFechamentoMotorista(f) {
  const ehFirst = f.operacao_tipo === 'first';
  return `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px">
      <div>
        <div style="font-size:12px;color:var(--txt-sec)">
          ${f.periodo_inicio ? fData(f.periodo_inicio) + ' a ' + fData(f.periodo_fim) : '—'} ·
          ${f.itens.length} ${ehFirst ? 'coleta(s)' : 'rota(s)'}
        </div>
        <span class="badge ${f.status}" style="margin-top:6px">${lFechStatus(f.status)}</span>
      </div>
      <div style="text-align:right">
        <div style="font-size:11px;color:var(--txt-sec);text-transform:uppercase;letter-spacing:.05em">Total</div>
        <div style="font-size:24px;font-weight:800;color:var(--verde-txt)">${moeda(f.valor_total)}</div>
      </div>
    </div>

    ${f.obs_admin ? `<div class="alerta" style="font-size:12.5px">💬 ${esc(f.obs_admin)}</div>` : ''}

    ${f.ajustes?.length ? `
      <div class="bloco" style="margin-bottom:12px">
        <div class="bloco-titulo">⚖️ Seus ajustes</div>
        <div style="display:grid;gap:8px">
          ${f.ajustes.map(a => `
            <div class="ajuste-linha ${a.status}">
              <div>
                <strong>${esc(rotuloCampoAjuste(a.campo))}</strong>
                ${a.num_rota ? `<span class="tag">Rota ${esc(a.num_rota)}</span>` : ''}
                <div class="ajuste-valores">
                  ${moeda(a.valor_original)} → <strong>${a.valor_ajustado != null ? moeda(a.valor_ajustado) : '—'}</strong>
                </div>
                ${a.observacao ? `<div class="ajuste-obs">${esc(a.observacao)}</div>` : ''}
                ${a.resposta ? `<div class="ajuste-resposta"><strong>Resposta:</strong> ${esc(a.resposta)}</div>` : ''}
              </div>
              <span class="badge ${a.status === 'aceito' ? 'aprovado' : a.status === 'recusado' ? 'reprovado' : 'aberto'}">
                ${a.status === 'aceito' ? 'Aceito' : a.status === 'recusado' ? 'Recusado' : 'Em aberto'}
              </span>
            </div>`).join('')}
        </div>
      </div>` : ''}

    <div class="bloco-titulo">Rotas deste fechamento</div>
    <div class="tabela-rolagem">
      <table class="tabela-frete tabela-rotas">
        <thead>
          <tr>
            <th>Rota</th><th>Data</th><th>Placa</th>
            ${ehFirst ? '<th>KM</th>' : '<th>KM</th><th>Paradas</th>'}
            <th>Frete</th><th>Pedágio</th><th>Dom/Fer.</th><th>Desloc.</th><th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${f.itens.map(i => `
            <tr>
              <td>${esc(i.num_rota || '—')}</td>
              <td>${fData(i.data_viagem)}</td>
              <td>${esc(i.placa || '—')}</td>
              ${ehFirst
                ? `<td>${i.km_total != null ? Number(i.km_total).toLocaleString('pt-BR') : (i.km != null ? Number(i.km).toLocaleString('pt-BR') : '—')}</td>`
                : `<td>${i.km != null ? Number(i.km).toLocaleString('pt-BR') : '—'}</td>
                   <td>${i.qt_paradas ?? '—'}</td>`}
              <td>${moeda(i.valor_frete)}</td>
              <td>${moeda(i.valor_pedagio)}</td>
              <td>${moeda(i.valor_dom_feriado)}</td>
              <td>${moeda(i.valor_deslocamento)}</td>
              <td><strong>${moeda(i.valor_calculado)}</strong></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>

    ${blocoAnexosFechamento(f)}`;
}

// ── Comprovantes: a prova fica junto do valor discutido ──
// Antes o motorista discordava de um pedágio e mandava a foto do cupom por
// WhatsApp; quando o financeiro ia analisar, a foto já tinha se perdido na
// conversa. Aqui ela fica presa ao fechamento, dos dois lados à vista.
const ICONE_ANEXO = {
  pedagio: '🛣️', abastecimento: '⛽', manutencao: '🔧',
  nota: '🧾', recibo: '📄', foto: '📷', outro: '📎',
};
const ROTULO_ANEXO = {
  pedagio: 'Pedágio', abastecimento: 'Abastecimento', manutencao: 'Manutenção',
  nota: 'Nota fiscal', recibo: 'Recibo', foto: 'Foto', outro: 'Outro',
};

function blocoAnexosFechamento(f) {
  const anexos = f.anexos || [];
  const podeAnexar = ['enviado', 'em_analise', 'contestado'].includes(f.status);
  const souMotorista = S.user?.perfil === 'motorista';

  return `
    <div class="bloco" style="margin-top:14px">
      <div class="bloco-titulo">📎 Comprovantes${anexos.length ? ` <span>(${anexos.length})</span>` : ''}</div>
      <p style="font-size:12.5px;color:var(--txt-sec);margin-bottom:4px">
        ${souMotorista
          ? 'Anexe aqui o cupom de pedágio, a nota do abastecimento ou a foto que comprova o que você está apontando. Imagem ou PDF, até 5MB cada.'
          : 'Comprovantes anexados a este fechamento.'}
      </p>
      <div class="anexos-lista" id="anexos-lista">
        ${anexos.length ? anexos.map(a => `
          <div class="anexo-item">
            <div class="anexo-ic">${ICONE_ANEXO[a.tipo] || '📎'}</div>
            <div class="anexo-txt">
              <div class="anexo-nome">${esc(a.descricao || a.nome_arquivo || ROTULO_ANEXO[a.tipo] || 'Comprovante')}</div>
              <div class="anexo-sub">${esc(ROTULO_ANEXO[a.tipo] || 'Outro')} · ${a.enviado_por === 'motorista' ? 'enviado por você' : 'enviado pelo escritório'} · ${fDataH(a.criado_em)}</div>
            </div>
            <div class="anexo-acoes">
              <button class="btn ghost sm" onclick="verAnexoFechamento('${a.id}')">👁️ Ver</button>
              ${podeAnexar && (!souMotorista || a.enviado_por === 'motorista')
                ? `<button class="btn ghost sm" onclick="removerAnexoFechamento('${a.id}')">🗑️</button>` : ''}
            </div>
          </div>`).join('')
        : '<p style="font-size:13px;color:var(--txt-sec)">Nenhum comprovante anexado ainda.</p>'}
      </div>
      ${podeAnexar ? `
        <div class="card-acoes" style="margin-top:12px">
          <button class="btn outline sm" onclick="abrirAnexoFechamento()">📎 Anexar comprovante</button>
        </div>` : ''}
    </div>`;
}

let anexoFechamentoArquivo = null;

function abrirAnexoFechamento() {
  anexoFechamentoArquivo = null;
  v('man-tipo').value = 'pedagio';
  v('man-desc').value = '';
  v('man-arq').value  = '';
  document.getElementById('man-arq-nome').textContent = 'Clique ou arraste um arquivo aqui';
  document.getElementById('drop-man-arq').classList.remove('preenchido');
  document.getElementById('man-erro').style.display = 'none';
  abrirModal('m-anexo-fech');
}

async function prepararAnexoFechamento(input) {
  const r = await receberArquivo(input, { rotulo: 'Comprovante',
    idNome: 'man-arq-nome', idDrop: 'drop-man-arq' });
  anexoFechamentoArquivo = r ? { dados: r.dados, nome: r.nome } : null;
}

async function salvarAnexoFechamento() {
  const erroEl = document.getElementById('man-erro');
  erroEl.style.display = 'none';
  if (!anexoFechamentoArquivo) {
    erroEl.textContent = 'Escolha o arquivo do comprovante.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.anexarComprovante(idDoFechamentoNaTela(), {
      tipo:         v('man-tipo').value,
      descricao:    v('man-desc').value.trim(),
      nome_arquivo: anexoFechamentoArquivo.nome,
      arquivo:      anexoFechamentoArquivo.dados,
    });
    fechar('m-anexo-fech');
    toast('ok', 'Comprovante anexado!');
    await recarregarAnexos();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// O mesmo bloco aparece nos dois lados: no modal do motorista e no do
// financeiro. Qual dos dois está aberto decide de quem é o id.
function idDoFechamentoNaTela() {
  const abertoMotorista = document.getElementById('m-meu-fech')?.style.display !== 'none';
  return abertoMotorista ? fechamentoAbertoId : (fechamentoEmEdicao || fechamentoAbertoId);
}

// Recarrega só o bloco de anexos: reabrir o fechamento inteiro faria a tela
// piscar e perderia a rolagem de quem está conferindo linha a linha.
async function recarregarAnexos() {
  try {
    const id = idDoFechamentoNaTela();
    if (!id) return;
    const f = await API.fechamento(id);
    if (S.user?.perfil === 'motorista') S.fechamentoAberto = f; else S.fechamentoEdicao = f;
    const bloco = document.getElementById('anexos-lista')?.closest('.bloco');
    if (bloco) bloco.outerHTML = blocoAnexosFechamento(f);
  } catch { /* a lista continua como estava; o anexo já foi salvo */ }
}

async function verAnexoFechamento(id) {
  pStart();
  try {
    const a = await API.anexoFech(id);
    const janela = window.open('', '_blank');
    if (!janela) { toast('erro', 'Libere as janelas pop-up para ver o comprovante.'); return; }
    const titulo = esc(a.descricao || a.nome_arquivo || 'Comprovante');
    const ehPdf = String(a.arquivo).startsWith('data:application/pdf');
    janela.document.write(`<!doctype html><meta charset="utf-8"><title>${titulo}</title>
      <style>body{margin:0;background:#0B1120;display:flex;align-items:center;justify-content:center;min-height:100vh}
        img{max-width:100%;max-height:100vh}iframe{border:0;width:100vw;height:100vh}</style>
      ${ehPdf ? `<iframe src="${a.arquivo}"></iframe>` : `<img src="${a.arquivo}" alt="${titulo}">`}`);
    janela.document.close();
  } catch (e) { toast('erro', e.message); }
  finally { pEnd(); }
}

function removerAnexoFechamento(id) {
  confirmarAcao({
    titulo: 'Remover este comprovante?',
    texto: 'Ele sai do fechamento e quem for analisar não vai mais vê-lo.',
    icone: '🗑️', textoOk: 'Remover', perigo: true,
    aoConfirmar: async () => {
      try {
        await API.removerAnexoFech(id);
        toast('ok', 'Comprovante removido.');
        await recarregarAnexos();
      } catch (e) { toast('erro', e.message); }
    }
  });
}

const rotuloCampoAjuste = c =>
  (CAMPOS_AJUSTE.find(x => x.chave === c) || {}).rotulo || (c === 'km' ? 'KM' : 'OUTRO');

function confirmarConferencia() {
  confirmarAcao({
    titulo: 'Confirmar que está tudo certo?',
    texto: 'Você concorda com os valores deste fechamento. Depois disso ele segue para pagamento.',
    icone: '✅', textoOk: 'Confirmar',
    aoConfirmar: async () => {
      try {
        await API.conferirFech(fechamentoAbertoId);
        fechar('m-meu-fech');
        toast('ok', 'Fechamento conferido!');
        carregarMeuFaturamento();
      } catch (e) { toast('erro', e.message); }
    }
  });
}

// ── Controle de Ajustes: a tela onde ele aponta a divergência ──
function abrirControleAjustes() {
  const f = S.fechamentoAberto;
  if (!f) return;
  document.getElementById('maj-titulo').innerHTML =
    `Controle de Ajustes de Faturamento — <span>${esc(f.quinzena || f.mes_ref)}</span>`;

  const box = document.getElementById('maj-corpo');
  box.innerHTML = `
    <p style="font-size:12.5px;color:var(--txt-sec);margin-bottom:12px">
      Preencha só o que estiver diferente. O que você deixar em branco continua como está.
      Cada linha é uma rota; escreva sempre o motivo, é o que o financeiro vai ler.
    </p>
    <div class="campo">
      <label>Observação geral (opcional)</label>
      <textarea id="maj-obs-geral" rows="2" placeholder="Algo que valha para o fechamento inteiro…"></textarea>
    </div>
    ${f.itens.map((i, idx) => `
      <div class="ajuste-rota" data-item="${i.id}">
        <div class="ajuste-rota-h" onclick="toggleAjusteRota(${idx})">
          <div>
            <strong>Rota ${esc(i.num_rota || '#' + (idx + 1))}</strong>
            <span class="card-sub">${fData(i.data_viagem)}${i.placa ? ' · ' + esc(i.placa) : ''} · ${moeda(i.valor_calculado)}</span>
          </div>
          <span class="ajuste-rota-chev" id="chev-aj-${idx}">›</span>
        </div>
        <div class="ajuste-rota-corpo" id="corpo-aj-${idx}" style="display:none">
          <div class="tabela-rolagem">
            <table class="tabela-frete tabela-ajuste">
              <thead><tr><th>Item</th><th>Valor</th><th>Valor a ajustar</th><th>Observação</th></tr></thead>
              <tbody>
                ${CAMPOS_AJUSTE.map(c => `
                  <tr>
                    <td>${c.rotulo}</td>
                    <td>${c.dinheiro ? moeda(i[c.coluna] || 0) : (i[c.coluna] ?? 0)}</td>
                    <td><input type="number" step="0.01" min="0" class="aj-valor"
                               data-item="${i.id}" data-campo="${c.chave}" placeholder="0"></td>
                    <td><input type="text" class="aj-obs" maxlength="500"
                               data-item="${i.id}" data-campo="${c.chave}" placeholder="Motivo"></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>`).join('')}
    <div id="maj-erro" class="alerta erro" style="display:none;margin-top:12px"></div>`;

  abrirModal('m-ajustes');
  // A primeira rota já abre: mostra de cara o que se espera que ele preencha.
  if (f.itens.length) toggleAjusteRota(0);
}

function toggleAjusteRota(idx) {
  const corpo = document.getElementById('corpo-aj-' + idx);
  const chev  = document.getElementById('chev-aj-' + idx);
  if (!corpo) return;
  const abrindo = corpo.style.display === 'none';
  corpo.style.display = abrindo ? '' : 'none';
  if (chev) chev.textContent = abrindo ? '⌄' : '›';
}

async function enviarContestacao() {
  const erroEl = document.getElementById('maj-erro');
  erroEl.style.display = 'none';

  const porChave = new Map();
  document.querySelectorAll('#maj-corpo .aj-valor').forEach(el => {
    const chave = el.dataset.item + '|' + el.dataset.campo;
    porChave.set(chave, { id_item: el.dataset.item, campo: el.dataset.campo, valor_ajustado: el.value.trim() });
  });
  document.querySelectorAll('#maj-corpo .aj-obs').forEach(el => {
    const chave = el.dataset.item + '|' + el.dataset.campo;
    const atual = porChave.get(chave) || { id_item: el.dataset.item, campo: el.dataset.campo };
    atual.observacao = el.value.trim();
    porChave.set(chave, atual);
  });

  // Só vai o que ele realmente preencheu.
  const ajustes = [...porChave.values()]
    .filter(a => (a.valor_ajustado !== '' && a.valor_ajustado != null) || a.observacao)
    .map(a => ({ ...a, valor_ajustado: a.valor_ajustado === '' ? null : Number(a.valor_ajustado) }));

  const obs = v('maj-obs-geral').value.trim();
  if (!ajustes.length && !obs) {
    erroEl.textContent = 'Preencha ao menos um valor a ajustar ou escreva uma observação.';
    erroEl.style.display = '';
    return;
  }
  const semMotivo = ajustes.find(a => a.valor_ajustado != null && !a.observacao);
  if (semMotivo) {
    erroEl.textContent = 'Todo valor ajustado precisa de uma observação explicando o motivo.';
    erroEl.style.display = '';
    return;
  }

  try {
    await API.contestarFech(fechamentoAbertoId, { ajustes, obs_motorista: obs || undefined });
    fechar('m-ajustes');
    fechar('m-meu-fech');
    toast('ok', 'Contestação enviada! O financeiro vai analisar.');
    carregarMeuFaturamento();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

// ── Descontos que o motorista vê ──
async function carregarMeusDescontos() {
  const lista = document.getElementById('lista-meus-descontos');
  if (!lista) return;
  try {
    const { total, descontos } = await API.descontos();
    document.getElementById('meus-descontos-total').textContent = moeda(total);
    if (!descontos.length) {
      lista.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Nenhum desconto lançado. 👍</p>';
      return;
    }
    lista.innerHTML = descontos.map(d => `
      <div class="card">
        <div class="card-h">
          <div>
            <div class="card-nome">${ICONE_DESCONTO[d.tipo] || '💸'} ${esc(rotuloDesconto(d.tipo))}</div>
            <div class="card-sub">${esc(d.descricao)}</div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:800;color:var(--verm-txt)">− ${moeda(d.valor)}</div>
            <span class="badge ${d.status}">${lStatusDesconto(d.status)}</span>
          </div>
        </div>
        <div class="card-meta">
          <span class="tag">📅 ${fData(d.data_ref)}</span>
          ${d.quinzena ? `<span class="tag">🗓️ ${esc(d.quinzena)}</span>` : ''}
          ${d.tem_comprovante ? `<button class="tag" style="border:none;cursor:pointer;font:inherit" onclick="verComprovanteDesconto('${jsStr(d.id)}')">📎 Comprovante</button>` : ''}
        </div>
        ${d.contestacao ? `<div class="ajuste-obs" style="margin-top:8px"><strong>Sua contestação:</strong> ${esc(d.contestacao)}</div>` : ''}
        ${d.resposta ? `<div class="ocor-resposta"><div class="ocor-resposta-tit">Resposta do financeiro</div><div style="font-size:13px">${esc(d.resposta)}</div></div>` : ''}
        ${d.status === 'ativo' ? `
          <div class="card-acoes">
            <button class="btn ghost sm" onclick="abrirContestarDesconto('${jsStr(d.id)}','${jsStr(d.descricao)}')">⚖️ Não concordo</button>
          </div>` : ''}
      </div>`).join('');
  } catch (e) {
    lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

const ICONE_DESCONTO = {
  avaria: '📦', falta: '📅', combustivel: '⛽', adiantamento: '💵',
  multa: '🚨', epi: '🦺', manutencao: '🔧', sla: '🎯', outro: '💸',
};
const rotuloDesconto = t => ({
  avaria: 'Avaria', falta: 'Falta', combustivel: 'Combustível', adiantamento: 'Adiantamento',
  multa: 'Multa', epi: 'EPI', manutencao: 'Manutenção', sla: 'Meta SLA', outro: 'Outro',
}[t] || t);
const lStatusDesconto = s => ({
  ativo: 'Ativo', contestado: 'Contestado', cancelado: 'Cancelado', aplicado: 'Aplicado',
}[s] || s);

function abrirContestarDesconto(id, descricao) {
  v('mcd-id').value = id;
  v('mcd-texto').value = '';
  document.getElementById('mcd-desc').textContent = descricao;
  document.getElementById('mcd-erro').style.display = 'none';
  abrirModal('m-contestar-desconto');
}

async function enviarContestacaoDesconto() {
  const erroEl = document.getElementById('mcd-erro');
  erroEl.style.display = 'none';
  try {
    await API.contestarDesconto(v('mcd-id').value, v('mcd-texto').value.trim());
    fechar('m-contestar-desconto');
    toast('ok', 'Contestação enviada.');
    carregarMeusDescontos();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

// ══════════════════════════════════════════════════════════
//  LADO DO ESCRITÓRIO — montar e enviar o faturamento
// ══════════════════════════════════════════════════════════
let fechamentoEmEdicao = null;

function tabOperacaoFin(btn, operacao) {
  S.operacaoFin = operacao;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarFechamentos();
}

async function abrirNovoFaturamento() {
  document.getElementById('mnf-erro').style.display = 'none';
  const hoje = new Date();
  const dia = hoje.getDate();
  // Sugere a quinzena corrente — é o que o financeiro vai fechar em 9 de 10 vezes.
  const ini = new Date(hoje.getFullYear(), hoje.getMonth(), dia <= 15 ? 1 : 16);
  const fim = dia <= 15
    ? new Date(hoje.getFullYear(), hoje.getMonth(), 15)
    : new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
  const iso = d => d.toISOString().slice(0, 10);
  v('mnf-inicio').value = iso(ini);
  v('mnf-fim').value    = iso(fim);

  const sel = v('mnf-mot');
  sel.innerHTML = '<option>Carregando…</option>';
  abrirModal('m-novo-fat');
  try {
    const { dados } = await API.motoristas({ limit: 500, status: 'aprovado' });
    const doTipo = dados.filter(m => (m.operacao_tipo || 'last') === (S.operacaoFin || 'last'));
    sel.innerHTML = doTipo.length
      ? doTipo.map(m => `<option value="${m.id}">${esc(m.nome)}${m.operacao ? ' · ' + esc(m.operacao) : ''}</option>`).join('')
      : '<option value="">Nenhum motorista aprovado nesta operação</option>';
  } catch { sel.innerHTML = '<option value="">Erro ao carregar</option>'; }
}

async function criarFaturamento() {
  const erroEl = document.getElementById('mnf-erro');
  erroEl.style.display = 'none';
  try {
    const f = await API.criarFechamento({
      id_motorista:   v('mnf-mot').value,
      periodo_inicio: v('mnf-inicio').value,
      periodo_fim:    v('mnf-fim').value,
    });
    fechar('m-novo-fat');
    toast('ok', 'Faturamento aberto. Agora importe as rotas.');
    abrirEdicaoFaturamento(f.id);
  } catch (e) {
    // Já existe um rascunho para essa quinzena: em vez de barrar, leva para ele.
    if (e.dados?.id) {
      fechar('m-novo-fat');
      toast('aviso', e.message);
      abrirEdicaoFaturamento(e.dados.id);
      return;
    }
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

async function abrirEdicaoFaturamento(id) {
  pStart();
  try {
    const f = await API.fechamento(id);
    fechamentoEmEdicao = id;
    S.fechamentoEdicao = f;
    document.getElementById('mef-titulo').innerHTML =
      `Faturamento <span>${esc(f.motorista_nome)}</span>`;
    renderEdicaoFaturamento(f);
    abrirModal('m-editar-fat');
  } catch (e) { toast('erro', e.message); }
  finally { pEnd(); }
}

function renderEdicaoFaturamento(f) {
  const editavel = f.status === 'rascunho';
  document.getElementById('mef-corpo').innerHTML = `
    <div class="card-meta" style="margin-bottom:12px">
      ${selosOperacao({ operacao: f.operacao_nome, operacao_tipo: f.operacao_tipo,
                        cod_hub: f.cod_hub, hub_cidade: f.hub_cidade, hub_uf: f.hub_uf })}
      <span class="tag">🗓️ ${esc(f.quinzena || f.mes_ref)}</span>
      <span class="tag">📅 ${f.periodo_inicio ? fData(f.periodo_inicio) + ' a ' + fData(f.periodo_fim) : '—'}</span>
      <span class="badge ${f.status}">${lFechStatusCurto(f.status)}</span>
    </div>

    ${editavel ? `
      <div class="bloco" style="border-left:3px solid var(--brand-green)">
        <div class="bloco-titulo">📥 Importar as rotas da quinzena</div>
        <p style="font-size:12.5px;color:var(--txt-sec);line-height:1.6;margin-bottom:10px">
          Aceita <strong>.csv</strong> e <strong>.xlsx</strong>. A primeira linha precisa ser o cabeçalho.
          Colunas reconhecidas: rota, data, placa, tipo_viagem, km, qt_paradas, valor_km, valor_parada,
          valor_frete, valor_pedagio, valor_dom_feriado, valor_deslocamento, valor_ajudante, valor_total.
          <button class="btn-link" onclick="baixarModeloPlanilha()">Baixar planilha modelo</button>
        </p>
        <div class="upload-drop" id="drop-mef-arquivo" onclick="document.getElementById('mef-arquivo').click()">
          <input type="file" id="mef-arquivo" accept=".csv,.xlsx,.xls" onchange="lerPlanilhaRotas(this)" style="display:none">
          <i data-lucide="upload-cloud"></i>
          <div class="upload-drop-txt" id="mef-arquivo-nome">Clique ou arraste a planilha aqui</div>
        </div>
        <div id="mef-import-res" style="display:none;margin-top:10px"></div>
      </div>` : ''}

    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin:14px 0 8px">
      <div class="bloco-titulo" style="margin:0">Rotas (${f.itens.length})</div>
      <div style="text-align:right">
        <div style="font-size:11px;color:var(--txt-sec);text-transform:uppercase;letter-spacing:.05em">Total</div>
        <div style="font-size:22px;font-weight:800;color:var(--verde-txt)" id="mef-total">${moeda(f.valor_total)}</div>
      </div>
    </div>

    ${f.itens.length ? `
      <div class="tabela-rolagem">
        <table class="tabela-frete tabela-rotas">
          <thead>
            <tr><th>Rota</th><th>Data</th><th>Placa</th><th>KM</th><th>Paradas</th>
                <th>Frete</th><th>Pedágio</th><th>Dom/Fer.</th><th>Desloc.</th><th>Total</th>
                ${editavel ? '<th></th>' : ''}</tr>
          </thead>
          <tbody>
            ${f.itens.map(i => `
              <tr>
                <td>${esc(i.num_rota || '—')}</td>
                <td>${fData(i.data_viagem)}</td>
                <td>${esc(i.placa || '—')}</td>
                <td>${i.km != null ? Number(i.km).toLocaleString('pt-BR') : '—'}</td>
                <td>${i.qt_paradas ?? '—'}</td>
                <td>${moeda(i.valor_frete)}</td>
                <td>${moeda(i.valor_pedagio)}</td>
                <td>${moeda(i.valor_dom_feriado)}</td>
                <td>${moeda(i.valor_deslocamento)}</td>
                <td><strong>${moeda(i.valor_calculado)}</strong></td>
                ${editavel ? `<td><button class="btn-x" title="Remover" onclick="removerRotaFaturamento('${jsStr(i.id)}')">✕</button></td>` : ''}
              </tr>`).join('')}
          </tbody>
        </table>
      </div>` : '<p style="font-size:13px;color:var(--txt-sec)">Nenhuma rota ainda. Importe a planilha acima.</p>'}

    ${f.ajustes?.length ? `
      <hr class="sep">
      <div class="bloco-titulo">⚖️ Ajustes pedidos pelo motorista</div>
      ${f.obs_motorista ? `<div class="alerta" style="font-size:12.5px">💬 ${esc(f.obs_motorista)}</div>` : ''}
      <div style="display:grid;gap:8px;margin-top:8px">
        ${f.ajustes.map(a => `
          <div class="ajuste-linha ${a.status}">
            <div>
              <strong>${esc(rotuloCampoAjuste(a.campo))}</strong>
              ${a.num_rota ? `<span class="tag">Rota ${esc(a.num_rota)}</span>` : ''}
              <div class="ajuste-valores">${moeda(a.valor_original)} → <strong>${a.valor_ajustado != null ? moeda(a.valor_ajustado) : '—'}</strong></div>
              ${a.observacao ? `<div class="ajuste-obs">${esc(a.observacao)}</div>` : ''}
              ${a.resposta ? `<div class="ajuste-resposta"><strong>Resposta:</strong> ${esc(a.resposta)}</div>` : ''}
            </div>
            ${a.status === 'aberto' ? `
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button class="btn ghost sm" onclick="responderAjuste('${jsStr(a.id)}','recusado')">Recusar</button>
                <button class="btn sm" style="background:var(--verde-fundo);color:#fff" onclick="responderAjuste('${jsStr(a.id)}','aceito')">Aceitar</button>
              </div>`
              : `<span class="badge ${a.status === 'aceito' ? 'aprovado' : 'reprovado'}">${a.status === 'aceito' ? 'Aceito' : 'Recusado'}</span>`}
          </div>`).join('')}
      </div>` : ''}

    ${f.status === 'rascunho' ? '' : blocoAnexosFechamento(f)}

    <div id="mef-erro" class="alerta erro" style="display:none;margin-top:12px"></div>`;

  const acoes = document.getElementById('mef-acoes');
  if (f.status === 'rascunho') {
    acoes.innerHTML = `
      <button class="btn ghost" onclick="fechar('m-editar-fat')">Fechar</button>
      <button class="btn ghost" onclick="apagarFaturamento('${jsStr(f.id)}')">🗑️ Apagar</button>
      <button class="btn primario" onclick="enviarFaturamento('${jsStr(f.id)}')">📤 Enviar ao motorista</button>`;
  } else if (['conferido', 'em_analise', 'enviado'].includes(f.status)) {
    acoes.innerHTML = `
      <button class="btn ghost" onclick="fechar('m-editar-fat')">Fechar</button>
      <button class="btn primario" onclick="mudarStatusFechamento('${jsStr(f.id)}','aprovado')">✅ Aprovar</button>`;
  } else if (f.status === 'aprovado') {
    acoes.innerHTML = `
      <button class="btn ghost" onclick="fechar('m-editar-fat')">Fechar</button>
      <button class="btn primario" onclick="mudarStatusFechamento('${jsStr(f.id)}','pago')">💰 Marcar como pago</button>`;
  } else {
    acoes.innerHTML = `<button class="btn primario" onclick="fechar('m-editar-fat')">Fechar</button>`;
  }
  if (window.lucide) lucide.createIcons();
}

// ── Leitura da planilha, no navegador ──
// CSV é lido aqui mesmo; XLSX precisa da biblioteca, carregada só quando alguém
// escolhe um arquivo desses — não faz sentido pesar o carregamento da página
// inteira por causa de uma tela que a maioria dos perfis nem abre.
async function lerPlanilhaRotas(input) {
  const arq = input.files[0];
  if (!arq) return;
  const caixa = document.getElementById('mef-import-res');
  document.getElementById('mef-arquivo-nome').textContent = arq.name;
  caixa.style.display = '';
  caixa.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Lendo a planilha…</p>';

  try {
    let linhas;
    if (/\.csv$/i.test(arq.name)) {
      linhas = lerCsv(await arq.text());
    } else {
      linhas = await lerXlsx(arq);
    }
    if (!linhas.length) throw new Error('A planilha não tem nenhuma linha de dados.');
    S.linhasImportar = linhas;
    caixa.innerHTML = `
      <div class="alerta ok" style="font-size:12.5px">
        ${linhas.length} linha(s) lida(s). Confira a primeira antes de importar:
        <div style="margin-top:6px;font-family:monospace;font-size:11.5px;word-break:break-all">
          ${esc(JSON.stringify(linhas[0]).slice(0, 240))}
        </div>
      </div>
      <button class="btn primario sm" style="margin-top:8px" onclick="importarRotas()">📥 Importar ${linhas.length} rota(s)</button>`;
  } catch (e) {
    caixa.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
    S.linhasImportar = null;
  }
}

// Cabeçalhos que a operação usa, traduzidos para os nomes do sistema.
const COLUNAS_PLANILHA = {
  'rota': 'num_rota', 'num_rota': 'num_rota', 'numero da rota': 'num_rota', 'nº rota': 'num_rota',
  'data': 'data_viagem', 'data_viagem': 'data_viagem', 'data da viagem': 'data_viagem',
  'placa': 'placa', 'tipo de viagem': 'tipo_viagem', 'tipo_viagem': 'tipo_viagem',
  'indicador': 'indicador', 'km': 'km', 'km rodado': 'km',
  'paradas': 'qt_paradas', 'qt paradas': 'qt_paradas', 'qt_paradas': 'qt_paradas',
  'vlr km': 'valor_km', 'valor_km': 'valor_km', 'vlr parada': 'valor_parada', 'valor_parada': 'valor_parada',
  'frete': 'valor_frete', 'valor_frete': 'valor_frete',
  'pedagio': 'valor_pedagio', 'pedágio': 'valor_pedagio', 'valor_pedagio': 'valor_pedagio',
  'dom/feriado': 'valor_dom_feriado', 'dom feriado': 'valor_dom_feriado', 'valor_dom_feriado': 'valor_dom_feriado',
  'deslocamento': 'valor_deslocamento', 'valor_deslocamento': 'valor_deslocamento',
  'ajudante': 'valor_ajudante', 'valor_ajudante': 'valor_ajudante',
  'total': 'valor_total', 'valor_total': 'valor_total', 'valor total': 'valor_total',
  'observacao': 'observacoes', 'observação': 'observacoes', 'obs': 'observacoes',
};

const normalizarCabecalho = h => {
  const chave = String(h || '').trim().toLowerCase();
  return COLUNAS_PLANILHA[chave] || chave.replace(/\s+/g, '_');
};

// Datas na planilha vêm de tudo quanto é jeito: 27/08/2026, 2026-08-27, ou o
// número de série do Excel. Aqui viram sempre AAAA-MM-DD.
function normalizarData(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  const br = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (br) return `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  const serie = Number(s);
  if (isFinite(serie) && serie > 20000 && serie < 80000) {
    // Serial do Excel: dias desde 30/12/1899.
    return new Date(Date.UTC(1899, 11, 30) + serie * 86400000).toISOString().slice(0, 10);
  }
  return s;
}

function lerCsv(texto) {
  const linhas = texto.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
  if (linhas.length < 2) return [];
  // Separador: quem exporta do Excel no Brasil costuma sair com ponto e vírgula.
  const sep = (linhas[0].match(/;/g) || []).length > (linhas[0].match(/,/g) || []).length ? ';' : ',';
  const partir = linha => {
    const out = []; let atual = ''; let aspas = false;
    for (let i = 0; i < linha.length; i++) {
      const c = linha[i];
      if (c === '"') { if (aspas && linha[i + 1] === '"') { atual += '"'; i++; } else aspas = !aspas; }
      else if (c === sep && !aspas) { out.push(atual); atual = ''; }
      else atual += c;
    }
    out.push(atual);
    return out.map(x => x.trim());
  };
  const cab = partir(linhas[0]).map(normalizarCabecalho);
  return linhas.slice(1).map(l => {
    const cel = partir(l);
    const obj = {};
    cab.forEach((c, i) => { obj[c] = cel[i] ?? ''; });
    obj.data_viagem = normalizarData(obj.data_viagem);
    return obj;
  });
}

async function lerXlsx(arq) {
  if (!window.XLSX) {
    await new Promise((ok, falha) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = ok;
      s.onerror = () => falha(new Error('Não consegui carregar o leitor de Excel. Salve a planilha como .csv e tente de novo.'));
      document.head.appendChild(s);
    });
  }
  const buf = await arq.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const aba = wb.Sheets[wb.SheetNames[0]];
  const bruto = XLSX.utils.sheet_to_json(aba, { defval: '', raw: false });
  return bruto.map(linha => {
    const obj = {};
    for (const [k, v] of Object.entries(linha)) obj[normalizarCabecalho(k)] = v;
    obj.data_viagem = normalizarData(obj.data_viagem);
    return obj;
  });
}

async function importarRotas(ignorarDuplicadas) {
  const caixa = document.getElementById('mef-import-res');
  if (!S.linhasImportar?.length) return;
  caixa.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Importando…</p>';
  try {
    const r = await API.importarRotas(fechamentoEmEdicao, {
      linhas: S.linhasImportar,
      ignorar_duplicadas: !!ignorarDuplicadas,
    });
    toast('ok', `${r.importadas} rota(s) importada(s).`);
    S.linhasImportar = null;
    abrirEdicaoFaturamento(fechamentoEmEdicao);
  } catch (e) {
    const d = e.dados || {};
    caixa.innerHTML = `
      <div class="alerta erro" style="font-size:12.5px">
        ${esc(e.message)}
        ${d.problemas?.length ? `<ul class="pol-lista" style="margin-top:8px">${d.problemas.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      </div>
      ${d.duplicadas?.length ? `<button class="btn outline sm" style="margin-top:8px" onclick="importarRotas(true)">Importar mesmo assim, pulando as repetidas</button>` : ''}`;
  }
}

function baixarModeloPlanilha() {
  const cab = ['rota', 'data', 'placa', 'tipo_viagem', 'km', 'qt_paradas', 'valor_km', 'valor_parada',
               'valor_frete', 'valor_pedagio', 'valor_dom_feriado', 'valor_deslocamento', 'valor_ajudante', 'observacao'];
  const exemplo = ['412284650', '27/08/2026', 'RXO5I31', 'DISTRIBUICAO', '120', '95',
                   '0', '0', '499,20', '22,49', '0', '0', '0', ''];
  const csv = '﻿' + cab.join(';') + '\n' + exemplo.join(';') + '\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'modelo-rotas-faturamento.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function removerRotaFaturamento(id) {
  try {
    await API.delItemFech(id);
    abrirEdicaoFaturamento(fechamentoEmEdicao);
  } catch (e) { toast('erro', e.message); }
}

function apagarFaturamento(id) {
  confirmarAcao({
    titulo: 'Apagar este faturamento?',
    texto: 'As rotas importadas serão perdidas. Só vale para faturamento que ainda não foi enviado.',
    icone: '🗑️', textoOk: 'Apagar', perigo: true,
    aoConfirmar: async () => {
      try {
        await API.apagarFechamento(id);
        fechar('m-editar-fat');
        toast('ok', 'Faturamento apagado.');
        carregarFechamentos();
      } catch (e) { toast('erro', e.message); }
    }
  });
}

function enviarFaturamento(id) {
  confirmarAcao({
    titulo: 'Enviar ao motorista?',
    texto: 'Ele recebe um aviso e passa a poder conferir. Depois de enviado, as rotas não podem mais ser alteradas.',
    icone: '📤', textoOk: 'Enviar',
    aoConfirmar: async () => {
      try {
        await API.enviarFech(id);
        fechar('m-editar-fat');
        toast('ok', 'Enviado! O motorista já foi avisado.');
        carregarFechamentos();
      } catch (e) { toast('erro', e.message); }
    }
  });
}

async function responderAjuste(id, status) {
  if (status === 'aceito') {
    try {
      await API.responderAjuste(id, { status, resposta: 'Ajuste aceito.' });
      toast('ok', 'Ajuste aceito — o valor foi corrigido.');
      abrirEdicaoFaturamento(fechamentoEmEdicao);
    } catch (e) { toast('erro', e.message); }
    return;
  }
  // Recusar sem dizer por quê deixa o motorista sem saber o que fazer.
  abrirMotivoReprovacao({
    nome: 'este ajuste', oQue: 'o ajuste pedido',
    aoConfirmar: async motivo => {
      try {
        await API.responderAjuste(id, { status: 'recusado', resposta: motivo });
        toast('ok', 'Ajuste recusado com o motivo registrado.');
        abrirEdicaoFaturamento(fechamentoEmEdicao);
      } catch (e) { toast('erro', e.message); }
    }
  });
}

// ── Tabela de frete (consulta) ──
// Continua útil dos dois lados: o motorista confere o valor da coleta e o
// financeiro monta o faturamento do First com a mesma referência.
async function abrirTabelaFrete(qual) {
  abrirModal('m-frete');
  const box = document.getElementById('mf-conteudo');
  box.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    const t = await API.freteFirst(qual || S.tabelaFrete);
    document.getElementById('mf-titulo').textContent = `Frete · ${t.nome}`;

    // Reagrupa por faixa para desenhar a planilha do jeito que a operação conhece.
    const faixas = new Map();
    t.linhas.forEach(l => {
      const chave = `${l.km_min}-${l.km_max}`;
      if (!faixas.has(chave)) faixas.set(chave, { km_min: l.km_min, km_max: l.km_max, valores: {} });
      faixas.get(chave).valores[l.perfil] = l.valor;
    });

    const p4 = n => String(n).padStart(4, '0');
    box.innerHTML = `
      <table class="tabela-frete">
        <thead><tr><th>Faixa KM</th>${t.perfis.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead>
        <tbody>
          ${[...faixas.values()].sort((a, b) => a.km_min - b.km_min).map(f => `
            <tr>
              <td>${p4(f.km_min)}-${p4(f.km_max)}</td>
              ${t.perfis.map(x => `<td>${f.valores[x] != null ? moeda(f.valores[x]) : '—'}</td>`).join('')}
            </tr>`).join('')}
        </tbody>
      </table>`;
  } catch (e) {
    box.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

// ── Descontos, do lado do escritório ──
let comprovanteDesconto = null;

async function abrirNovoDesconto() {
  document.getElementById('mds-erro').style.display = 'none';
  ['mds-valor', 'mds-desc'].forEach(id => { v(id).value = ''; });
  v('mds-data').value = new Date().toISOString().slice(0, 10);
  v('mds-comp').value = '';
  document.getElementById('mds-comp-nome').textContent = 'Clique ou arraste um arquivo aqui';
  document.getElementById('drop-mds-comp').classList.remove('preenchido');
  comprovanteDesconto = null;

  const sel = v('mds-mot');
  sel.innerHTML = '<option>Carregando…</option>';
  abrirModal('m-desconto');
  try {
    const { dados } = await API.motoristas({ limit: 500 });
    sel.innerHTML = dados.map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join('');
  } catch { sel.innerHTML = '<option value="">Erro ao carregar</option>'; }
}

async function prepararComprovanteDesconto(input) {
  const r = await receberArquivo(input, { rotulo: 'Comprovante',
    idNome: 'mds-comp-nome', idDrop: 'drop-mds-comp' });
  comprovanteDesconto = r ? r.dados : null;
}

async function salvarDesconto() {
  const erroEl = document.getElementById('mds-erro');
  erroEl.style.display = 'none';
  try {
    await API.criarDesconto({
      id_motorista: v('mds-mot').value,
      tipo:         v('mds-tipo').value,
      valor:        parseFloat(v('mds-valor').value),
      data_ref:     v('mds-data').value,
      descricao:    v('mds-desc').value.trim(),
      comprovante:  comprovanteDesconto || undefined,
    });
    fechar('m-desconto');
    toast('ok', 'Desconto lançado. O motorista já foi avisado.');
    carregarDescontosAdmin();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

async function carregarDescontosAdmin() {
  const lista = document.getElementById('lista-desc-admin');
  if (!lista) return;
  try {
    const { descontos } = await API.descontos();
    S.descontosAdmin = descontos;
    renderDescontosAdmin();
  } catch (e) {
    lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

function renderDescontosAdmin() {
  const lista = document.getElementById('lista-desc-admin');
  if (!lista) return;
  const termo = normalizar(document.getElementById('busca-desc')?.value || '');
  let dados = S.descontosAdmin || [];
  // Segue a aba de operação escolhida, para não misturar Last e First.
  if (S.operacaoFin) dados = dados.filter(d => (d.operacao_tipo || 'last') === S.operacaoFin);
  if (termo) dados = dados.filter(d =>
    normalizar(d.motorista_nome).includes(termo) || normalizar(d.descricao).includes(termo));

  if (!dados.length) {
    lista.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Nenhum desconto lançado.</p>';
    return;
  }
  lista.innerHTML = dados.map(d => `
    <div class="card ${d.status === 'contestado' ? 'contestado' : ''}">
      <div class="card-h">
        <div>
          <div class="card-nome">${ICONE_DESCONTO[d.tipo] || '💸'} ${esc(d.motorista_nome)}</div>
          <div class="card-sub">${esc(d.descricao)}</div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:800;color:var(--verm-txt)">− ${moeda(d.valor)}</div>
          <span class="badge ${d.status}">${lStatusDesconto(d.status)}</span>
        </div>
      </div>
      <div class="card-meta">
        <span class="tag">📅 ${fData(d.data_ref)}</span>
        ${d.quinzena ? `<span class="tag">🗓️ ${esc(d.quinzena)}</span>` : ''}
        <span class="tag">${esc(rotuloDesconto(d.tipo))}</span>
        ${d.criado_por_nome ? `<span class="tag">👤 ${esc(d.criado_por_nome)}</span>` : ''}
      </div>
      ${d.contestacao ? `<div class="ajuste-obs" style="margin-top:8px"><strong>Contestação:</strong> ${esc(d.contestacao)}</div>` : ''}
      ${d.resposta ? `<div class="ajuste-resposta"><strong>Resposta:</strong> ${esc(d.resposta)}</div>` : ''}
      <div class="card-acoes">
        ${d.status === 'contestado' ? `<button class="btn primario sm" onclick="abrirResponderDesconto('${jsStr(d.id)}','${jsStr(d.contestacao || '')}')">💬 Responder</button>` : ''}
        ${d.status !== 'cancelado' ? `<button class="btn ghost sm" onclick="cancelarDesconto('${jsStr(d.id)}')">🗑️ Cancelar</button>` : ''}
      </div>
    </div>`).join('');
}

function abrirResponderDesconto(id, contestacao) {
  v('mrd-id').value = id;
  v('mrd-texto').value = '';
  document.getElementById('mrd-cancelar').checked = false;
  document.getElementById('mrd-contestacao').textContent = contestacao || '—';
  document.getElementById('mrd-erro').style.display = 'none';
  abrirModal('m-resp-desconto');
}

async function salvarRespostaDesconto() {
  const erroEl = document.getElementById('mrd-erro');
  erroEl.style.display = 'none';
  try {
    await API.responderDesconto(v('mrd-id').value, {
      resposta: v('mrd-texto').value.trim(),
      manter: !document.getElementById('mrd-cancelar').checked,
    });
    fechar('m-resp-desconto');
    toast('ok', 'Resposta enviada.');
    carregarDescontosAdmin();
  } catch (e) { erroEl.textContent = e.message; erroEl.style.display = ''; }
}

function cancelarDesconto(id) {
  confirmarAcao({
    titulo: 'Cancelar este desconto?',
    texto: 'Ele deixa de valer e o motorista é avisado.',
    icone: '🗑️', textoOk: 'Cancelar desconto', perigo: true,
    aoConfirmar: async () => {
      try {
        await API.editarDesconto(id, { status: 'cancelado' });
        toast('ok', 'Desconto cancelado.');
        carregarDescontosAdmin();
      } catch (e) { toast('erro', e.message); }
    }
  });
}

async function mudarStatusFechamento(id, status) {
  try {
    await API.statusFech(id, { status });
    fechar('m-editar-fat');
    toast('ok', status === 'pago' ? 'Marcado como pago.' : 'Fechamento aprovado.');
    carregarFechamentos();
  } catch (e) { toast('erro', e.message); }
}

// ── CONTEÚDO PARA MOTORISTAS (Treinamentos / Política de Valores / Sobre a Empresa) ──
// ── PARSER: transforma texto puro em blocos de timeline ───
// Convenção do texto: blocos principais separados por linha dupla em branco (\n\n\n);
// dentro de cada bloco, "Título\n\nCorpo" ou subseções "Subtítulo\nTexto" separadas por \n\n.
function renderCorpoSecao(corpoTexto) {
  const grupos = corpoTexto.split(/\n\n+/).map(g => g.trim()).filter(Boolean);
  return grupos.map(grupo => {
    const linhas = grupo.split('\n').map(l => l.trim()).filter(Boolean);
    const ehMarcador = l => /^([•·]|\d+\.)\s/.test(l);
    const semMarcador = l => l.replace(/^([•·]|\d+\.)\s*/, '');

    // Caso 1: todas as linhas são itens de lista
    if (linhas.every(ehMarcador)) {
      return '<ul>' + linhas.map(l => `<li>${esc(semMarcador(l))}</li>`).join('') + '</ul>';
    }
    // Caso 2: texto introdutório seguido só de itens de lista
    if (linhas.length > 1 && !ehMarcador(linhas[0]) && linhas.slice(1).every(ehMarcador)) {
      const intro = linhas[0].length < 60 ? `<strong>${esc(linhas[0])}</strong>` : esc(linhas[0]);
      return `<p>${intro}</p><ul>` +
        linhas.slice(1).map(l => `<li>${esc(semMarcador(l))}</li>`).join('') + '</ul>';
    }
    // Caso 3: subtítulo curto + parágrafo corrido
    if (linhas.length > 1 && linhas[0].length < 60 && !/[.!?]$/.test(linhas[0])) {
      return `<p><strong>${esc(linhas[0])}</strong><br>${esc(linhas.slice(1).join(' '))}</p>`;
    }
    // Caso 4: parágrafo simples
    return `<p>${esc(linhas.join(' '))}</p>`;
  }).join('');
}

function parseConteudoTimeline(texto) {
  const blocos = texto.split(/\n\n\n+/).map(b => b.trim()).filter(Boolean);
  if (!blocos.length) return null;

  const linhasPrimeiro = blocos[0].split('\n').map(l => l.trim()).filter(Boolean);
  const tituloPagina = linhasPrimeiro[0];
  const intro = linhasPrimeiro.slice(1).join(' ');

  let itensBrutos = blocos.slice(1);
  let rodape = null;
  if (itensBrutos.length > 1) {
    const linhasUltimo = itensBrutos[itensBrutos.length - 1].split('\n').map(l => l.trim()).filter(Boolean);
    if (linhasUltimo.length === 1) {
      rodape = linhasUltimo[0];
      itensBrutos = itensBrutos.slice(0, -1);
    }
  }

  const itens = itensBrutos.map(bloco => {
    const nl = bloco.indexOf('\n');
    const titulo = (nl === -1 ? bloco : bloco.slice(0, nl)).trim().replace(/^\d+\.\s*/, '');
    const corpo = nl === -1 ? '' : bloco.slice(nl).trim();
    return { titulo, corpoHtml: corpo ? renderCorpoSecao(corpo) : '' };
  });

  return { tituloPagina, intro, itens, rodape };
}

function renderTimelineHTML(parsed) {
  let html = '';
  if (parsed.intro) {
    html += `<p style="font-size:13.5px;color:var(--txt-sec);line-height:1.7;margin-bottom:20px">${esc(parsed.intro)}</p>`;
  }
  html += '<div class="timeline">';
  parsed.itens.forEach((item, i) => {
    html += `
      <div class="timeline-item marco">
        <div class="timeline-dot">${i + 1}</div>
        <div class="timeline-card">
          <div class="timeline-title">${esc(item.titulo)}</div>
          <div class="timeline-body">${item.corpoHtml}</div>
        </div>
      </div>`;
  });
  html += '</div>';
  if (parsed.rodape) {
    html += `<p style="font-size:12px;color:var(--txt-muted);margin-top:18px;font-style:italic">${esc(parsed.rodape)}</p>`;
  }
  return html;
}

async function carregarConteudoTimeline(chave, elId, vazio) {
  const el = document.getElementById(elId);
  el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    const { valor } = await API.conteudo(chave);
    if (!valor || !valor.trim()) { el.innerHTML = `<p style="font-size:13px;color:var(--txt-sec)">${vazio}</p>`; return; }
    const parsed = parseConteudoTimeline(valor);
    el.innerHTML = parsed ? renderTimelineHTML(parsed) : `<div style="white-space:pre-line;font-size:13.5px;color:var(--txt-sec);line-height:1.7">${esc(valor)}</div>`;
  } catch (e) {
    el.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  } finally {
    animarItensTimeline('#' + elId);
  }
}
const carregarTreinamentos    = () => {
  carregarModulosTreinamento().then(animarModulosGrid);
  iniciarParalaxeDecorativa('s-treinamentos');
  carregarStatusTreinoLogistic();
  criarSlideStory('story-treinamentos', MODULOS_TREINAMENTO.map((m, i) => ({
    imagem: `/img/slides/${m.id}-2.jpg`,
    numero: `Módulo ${i + 1} de ${MODULOS_TREINAMENTO.length}`,
    titulo: m.titulo,
    texto: m.desc,
  })), 'slide');
  carregarConteudoTimeline('treinamentos', 'treinamentos-conteudo', 'Nenhum treinamento publicado ainda.');
};
// ══════════════════════════════════════════════════════════
//  POLÍTICA DE VALORES — uma por operação
// ══════════════════════════════════════════════════════════
// Last e First pagam de formas diferentes, e dentro do Last cada região tem a
// própria tabela. O motorista abre a tela e já cai na política DELE; as outras
// ficam à mão para quem precisa consultar.
//
// Os valores do Last não são copiados para cá: vêm da operação cadastrada, que
// é a mesma fonte que o financeiro usa. Copiar número de tabela para dentro do
// código é como uma tabela ficar desatualizada.

const POLITICAS = {
  'last-sp': {
    nome: 'Last · Interior de São Paulo',
    sub: 'SSP22 São Carlos · SSP26 Franca · SSP55 Ribeirão Preto · SSP4 Cravinhos',
    tipo: 'last',
    cds: ['Last - São Carlos', 'Last - Franca', 'Last - Ribeirão Preto', 'Last - Cravinhos'],
    pdf: '/docs/politica-valores-last-sp.pdf',
    epis: true,
  },
  'last-contagem': {
    nome: 'Last · Contagem',
    sub: 'SMG1 — Contagem/MG',
    tipo: 'last',
    cds: ['Last - Contagem'],
    pdf: '/docs/politica-valores-last-contagem.pdf',
  },
  'last-parana': {
    nome: 'Last · Paraná',
    sub: 'SPR8 Campina Grande do Sul · SPR1 Curitiba · SPR3 Cascavel',
    tipo: 'last',
    cds: ['Last - Curitiba', 'Last - Campina Grande do Sul', 'Last - Cascavel'],
    pdf: '/docs/politica-valores-last-parana.pdf',
  },
  'last-sc': {
    nome: 'Last · Santa Catarina',
    sub: 'SSC1 Joinville · SSC3 Gaspar · SSC8 Itajaí · SSC9 Governador Celso Ramos',
    tipo: 'last',
    cds: ['Last - Joinville', 'Last - Gaspar', 'Last - Itajaí', 'Last - Governador Celso Ramos'],
    pdf: '/docs/politica-valores-last-santa-catarina.pdf',
  },
  'last-outros': {
    nome: 'Last · Demais CDs',
    sub: 'Brasília · Flores da Cunha — mesmas regras, valores do próprio CD',
    tipo: 'last',
    cds: ['Last - Brasília', 'Last - Flores da Cunha'],
  },
  'first': {
    nome: 'First · Coletas',
    sub: 'Pagamento por faixa de KM rodado — todas as regiões',
    tipo: 'first',
    pdf: '/docs/politica-valores-first.pdf',
  },
};

// Descobre a política do motorista a partir do CD/operação dele.
function politicaDaOperacao(nomeOperacao, tipo) {
  if (tipo === 'first' || /^First/i.test(nomeOperacao || '')) return 'first';
  if (!nomeOperacao) return null;
  for (const [chave, p] of Object.entries(POLITICAS)) {
    if (p.cds?.includes(nomeOperacao)) return chave;
  }
  return 'last-outros';
}

async function carregarPoliticaValores() {
  document.getElementById('pv-grupos').style.display = '';
  document.getElementById('pv-detalhe').style.display = 'none';
  iniciarParalaxeDecorativa('s-politica-valores');

  const lista = document.getElementById('pv-lista');
  const minha = document.getElementById('pv-minha');
  const intro = document.getElementById('pv-intro');

  let chaveMinha = null;
  if (S.user?.perfil === 'motorista') {
    try {
      const op = await API.minhaOperacao();
      S.minhaOperacao = op;
      chaveMinha = politicaDaOperacao(op?.nome, op?.tipo);
    } catch {}
  }

  const cartao = (chave, destaque) => {
    const p = POLITICAS[chave];
    return `
      <div class="card" style="cursor:pointer${destaque ? ';border-left:3px solid var(--brand-green)' : ''}"
           onclick="abrirPoliticaGrupo('${chave}')">
        <div class="card-h">
          <div>
            <div class="card-nome">${p.tipo === 'first' ? '📦' : '🚚'} ${esc(p.nome)}</div>
            <div class="card-sub">${esc(p.sub)}</div>
          </div>
          ${destaque ? '<span class="badge aprovado">Sua operação</span>' : '<span class="card-chev">›</span>'}
        </div>
      </div>`;
  };

  if (chaveMinha) {
    intro.textContent = 'Esta é a política da sua operação. As demais ficam listadas abaixo, para consulta.';
    minha.style.display = '';
    minha.innerHTML = cartao(chaveMinha, true);
  } else {
    intro.textContent = 'Escolha a operação para ver a política de valores completa.';
    minha.style.display = 'none';
  }

  lista.innerHTML = Object.keys(POLITICAS)
    .filter(k => k !== chaveMinha)
    .map(k => cartao(k, false)).join('');
}

function fecharPoliticaGrupo() {
  trocarTelaHorizontal(
    document.getElementById('pv-detalhe'),
    document.getElementById('pv-grupos'),
    'voltar'
  );
}

async function abrirPoliticaGrupo(chave) {
  const p = POLITICAS[chave];
  if (!p) return;
  trocarTelaHorizontal(
    document.getElementById('pv-grupos'),
    document.getElementById('pv-detalhe'),
    'avancar'
  );
  const box = document.getElementById('pv-conteudo');
  box.innerHTML = loading();
  try {
    box.innerHTML = p.tipo === 'first'
      ? await montarPoliticaFirst(p)
      : await montarPoliticaLast(chave, p);
  } catch (e) {
    box.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

// Blocos que são idênticos nas quatro políticas do Last.
function blocoRegrasLast() {
  return `
    <div class="bloco">
      <div class="bloco-titulo">📋 Regras</div>
      <div class="pol-regras">
        <div class="pol-regra">
          <div class="pol-regra-ic">🛣️</div>
          <div><strong>Pedágios</strong><p>Todos os pedágios são pagos <strong>à parte</strong>, não sendo descontados do valor fixo.</p></div>
        </div>
        <div class="pol-regra">
          <div class="pol-regra-ic">📅</div>
          <div><strong>Faltas</strong><p>Em caso de falta em dia da escala, será descontado o valor da diária correspondente.</p></div>
        </div>
        <div class="pol-regra">
          <div class="pol-regra-ic">🎯</div>
          <div><strong>Meta de sucesso (SLA)</strong><p>É obrigatório realizar no mínimo <strong>90%</strong> de visitação das entregas da rota. O não cumprimento pode gerar desconto no valor da diária por insucesso nas entregas.</p></div>
        </div>
      </div>
    </div>`;
}

function blocoFluxoPagamento(modo) {
  const etapas = modo === 'first'
    ? [['🚛','Execução das coletas','Você coleta nos clientes e leva ao CD.'],
       ['📅','Fechamento quinzenal','As viagens são consolidadas conforme o período.'],
       ['📊','Cálculo pela tabela','O KM rodado define a faixa e o valor do frete.'],
       ['💳','Pagamento no cartão','Via cartão PAGBEM VISA, conforme calendário.'],
       ['💵','Adiantamento (opcional)','Até 80% do valor a receber, semanalmente.'],
       ['🔄','Continuidade','Com o pagamento realizado, você segue na operação.']]
    : [['🚛','Execução das rotas','Você realiza as entregas conforme a programação e escala.'],
       ['📅','Fechamento quinzenal','As viagens são consolidadas conforme o período de fechamento.'],
       ['📊','Emissão de relatórios','Relatórios de entregas e indicadores validados pela operação.'],
       ['💳','Pagamento no cartão','Via cartão PAGBEM VISA, conforme calendário.'],
       ['💵','Adiantamento (opcional)','Até 80% do valor a receber, semanalmente.'],
       ['🔄','Continuidade','Com o pagamento realizado, você segue na operação conforme sua escala.']];

  return `
    <div class="bloco">
      <div class="bloco-titulo">💳 Fluxo de pagamento</div>
      <div class="pol-fluxo">
        ${etapas.map(([ic, t, d], i) => `
          <div class="pol-etapa">
            <div class="pol-etapa-n">${String(i + 1).padStart(2, '0')}</div>
            <div class="pol-etapa-ic">${ic}</div>
            <div class="pol-etapa-t">${esc(t)}</div>
            <div class="pol-etapa-d">${esc(d)}</div>
          </div>`).join('')}
      </div>

      <div class="grid-2" style="margin-top:16px">
        <div>
          <div class="sub-titulo">🗓️ Calendário</div>
          <table class="tabela-frete" style="min-width:0">
            <thead><tr><th>Fechamento</th><th>Data de pagamento</th></tr></thead>
            <tbody>
              <tr><td>Viagens de 01 a 15</td><td>Dia 05 do mês seguinte</td></tr>
              <tr><td>Viagens de 16 a 31</td><td>Dia 20 do mês seguinte</td></tr>
            </tbody>
          </table>
        </div>
        <div>
          <div class="sub-titulo">💵 Adiantamento semanal (opcional)</div>
          <div style="font-size:13px;color:var(--txt-sec);line-height:1.7">
            Até <strong style="color:var(--verde-txt);font-size:19px">80%</strong> do valor a receber.<br>
            Solicitação opcional, de acordo com o perfil do parceiro.<br>
            Valor disponível mediante análise e liberação.<br>
            Ajuda no fluxo de caixa para o dia a dia.
          </div>
        </div>
      </div>
      <div class="dica" style="margin-top:10px">
        Sem adiantamento semanal, o pagamento é realizado após 30 dias, conforme a data de
        fechamento correspondente ao período das viagens.
      </div>
    </div>`;
}

function blocoDocumentacao(modo) {
  const comum = [
    'CNH do proprietário e do motorista (necessário exercer atividade remunerada)',
    'Ajudantes: documentação para cadastro (RG/CPF ou CNH)',
    'CNH nas categorias C, D, E: exame toxicológico atualizado (obrigatório)',
    'CRLV com exercício do ano atual',
    'ANTT e extrato',
    'Comprovante de residência',
    'PIS do proprietário e do motorista',
    'RG, frente e verso',
  ];
  const extras = modo === 'first'
    ? ['Certificado de Treinamento de Direção Defensiva (SEST/SENAT ou outra empresa certificada)']
    : [];

  return `
    <div class="bloco">
      <div class="bloco-titulo">📄 Documentação para cadastro</div>
      <p style="font-size:13px;color:var(--txt-sec);margin-bottom:10px">
        Gerenciadora de risco: <strong style="color:var(--txt)">${modo === 'first' ? 'ATLAS GR' : 'GUEP GR'}</strong> ·
        Veículos ${modo === 'first' ? 'com menos de <strong style="color:var(--txt)">15 anos</strong>' : 'até <strong style="color:var(--txt)">20 anos</strong>'} de fabricação.
      </p>
      <ul class="pol-lista">
        ${[...comum, ...extras].map(d => `<li>${d}</li>`).join('')}
      </ul>
      <div class="dica" style="margin-top:8px">
        <strong>Pessoa Jurídica:</strong> apresentar Cadastro de Contribuintes de ICMS.
        ${modo === 'first' ? '<br><strong>Diferencial:</strong> veículos com rastreador.' : ''}
      </div>
    </div>`;
}

function blocoAntt() {
  return `
    <div class="bloco" style="border-left:3px solid #E05878">
      <div class="bloco-titulo">⚠️ Aviso — Registro na ANTT (RNTRC)</div>
      <p style="font-size:13.5px;color:var(--txt);font-weight:700;margin-bottom:10px">
        A Imediato Nexway não faz pagamento sem vínculo na ANTT.
      </p>
      <div style="font-size:13px;color:var(--txt-sec);line-height:1.7">
        A ANTT regula, supervisiona e fiscaliza as atividades de prestação de serviços e de
        exploração da infraestrutura de transportes exercidas por terceiros.<br><br>
        <strong style="color:var(--txt)">O registro é obrigatório para todos os veículos que executem
        transporte rodoviário de carga com capacidade útil igual ou superior a 500 kg.</strong><br><br>
        O veículo de carga com placa vermelha precisa estar cadastrado no site da ANTT, assim como
        o condutor que trabalha no transporte de carga. Quem trabalha com transporte de carga sem
        possuir o RNTRC está cometendo uma infração.
      </div>
      <div class="alerta erro" style="margin-top:12px;font-size:12.5px">
        Em caso de venda, troca do veículo ou alteração para placa Mercosul, contate nossa equipe
        <strong>imediatamente</strong> para as orientações de movimentação de cadastro e registro na ANTT.
      </div>
    </div>`;
}

function blocoEpis() {
  return `
    <div class="bloco">
      <div class="bloco-titulo">🦺 Guia de segurança no trabalho</div>
      <div class="grid-2">
        <div>
          <div class="sub-titulo" style="color:var(--verde-txt)">✅ EPIs obrigatórios</div>
          <ul class="pol-lista">
            <li>Proteção de mão — luva Cut Oil 10.19.041.41 (CA 36606)</li>
            <li>Proteção de pé — bota Safetline (CA 7589)</li>
            <li>Proteção de cabeça — casquete Prime Gold (CA 38.352)</li>
            <li>Visibilidade — colete de alta visibilidade (padrão)</li>
          </ul>
        </div>
        <div>
          <div class="sub-titulo" style="color:#C23A5C">🚫 Acessórios e itens proibidos</div>
          <ul class="pol-lista pol-lista-nao">
            <li><strong>Anéis e jóias</strong> — risco de enroscar em carrocerias, pacotes e paleteiras, causando cortes ou fraturas</li>
            <li><strong>Brincos, piercings e adornos de corpo</strong> — risco gravíssimo de enroscar, causando cortes profundos, avulsões e mutilações</li>
            <li><strong>Bonés comuns</strong> — apenas no formato de casquete, pela segurança em caso de queda de pacotes</li>
            <li><strong>Colete em X</strong> — risco de enroscar em veículos em movimento, causando queda e atropelamento</li>
          </ul>
        </div>
      </div>
      <div class="dica" style="margin-top:8px">
        Proibido o uso visível de adereços de orelha, nariz, lábios ou qualquer outro local onde o
        enroscamento seja um risco.
      </div>
    </div>`;
}

function cabecalhoPolitica(p) {
  return `
    <div class="pol-capa">
      <div class="pol-capa-selo">${p.tipo === 'first' ? '📦 Operação First' : '🚚 Operação Last'}</div>
      <h3 class="pol-capa-titulo">${esc(p.nome)}</h3>
      <p class="pol-capa-sub">${esc(p.sub)}</p>
      <p class="pol-capa-lema">“Servir com paixão, conectando caminhos, pessoas e sonhos.”</p>
      ${p.pdf ? `<a class="btn outline sm" href="${p.pdf}" download target="_blank" rel="noopener"
                    style="text-decoration:none;margin-top:12px">⬇️ Baixar a apresentação em PDF</a>` : ''}
    </div>`;
}

async function montarPoliticaLast(chave, p) {
  // Os valores vêm da operação cadastrada — mesma fonte do financeiro.
  let ops = [];
  try {
    const todas = await API.operacoes();
    ops = p.cds ? todas.filter(o => p.cds.includes(o.nome)) : [];
  } catch {}

  const tabelas = ops.map(o => `
    <div style="margin-bottom:14px">
      ${ops.length > 1 ? `<div class="sub-titulo">${esc(o.nome.replace(/^Last\s*-\s*/, 'CD de '))}</div>` : ''}
      <div class="tabela-rolagem">
        <table class="tabela-frete" style="min-width:0">
          <thead><tr><th>Perfil do veículo</th><th>Ganho fixo mensal</th><th>Valor da diária</th></tr></thead>
          <tbody>
            ${(o.valores || []).map(v => `
              <tr>
                <td>${esc(v.perfil_veiculo)}</td>
                <td>${v.valor_fixo_mensal != null ? moeda(v.valor_fixo_mensal) : '—'}</td>
                <td>${moeda(v.valor_diaria)}</td>
              </tr>`).join('') || '<tr><td colspan="3">Valores não cadastrados.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>`).join('');

  return `
    ${cabecalhoPolitica(p)}
    <div class="bloco">
      <div class="bloco-titulo">💰 Tabela de valores</div>
      <p style="font-size:12.5px;color:var(--txt-sec);margin-bottom:12px">
        Operação Mercado Livre — rota fixa super dedicada. A diária é referência para desconto de
        falta; o ganho é fixo mensal.
      </p>
      ${tabelas || '<p style="font-size:13px;color:var(--txt-sec)">Valores não cadastrados para esta região.</p>'}
    </div>
    ${blocoRegrasLast()}
    ${blocoFluxoPagamento('last')}
    ${p.epis ? blocoEpis() : ''}
    ${blocoDocumentacao('last')}
    ${blocoAntt()}
    <div class="pol-fim">Obrigado pela parceria!</div>`;
}

async function montarPoliticaFirst(p) {
  return `
    ${cabecalhoPolitica(p)}
    <div class="bloco" style="border-left:3px solid var(--brand-green)">
      <div class="bloco-titulo">🚛 Como funciona a operação</div>
      <div style="font-size:13.5px;color:var(--txt-sec);line-height:1.75">
        Trabalhamos com o Mercado Livre realizando <strong style="color:var(--txt)">coletas</strong>.
        O motorista coleta em residências ou empresas e leva as mercadorias até o
        <strong style="color:var(--txt)">Centro de Distribuição (CD)</strong>.
      </div>
      <ul class="pol-lista" style="margin-top:12px">
        <li>Rotas com carregamento entre uma ou mais cidades</li>
        <li>Descarregamento no CD</li>
        <li>Média de dias rodados: <strong>3 a 4 vezes na semana</strong></li>
        <li>Média de pontos de coleta: <strong>1 a 20 pontos de parada</strong></li>
        <li>Faixa de KM rodado: varia de acordo com a região</li>
      </ul>
    </div>

    <div class="bloco">
      <div class="bloco-titulo">💰 Como funciona a tabela de fretes</div>
      <div style="font-size:13.5px;color:var(--txt-sec);line-height:1.75">
        O pagamento do frete é realizado de acordo com a <strong style="color:var(--txt)">faixa de KM
        rodado</strong>.
      </div>
      <div class="pol-conta">
        <div class="pol-conta-t">📍 Como contabilizamos o KM rodado</div>
        <div class="pol-conta-linha">➡️ 1º cliente → Centro de Distribuição (CD)</div>
        <div class="pol-conta-linha">⬅️ Centro de Distribuição (CD) → 1º cliente</div>
        <div class="pol-conta-nota">
          Somamos o KM da ida com o KM da volta para chegar ao KM total da rota.
        </div>
        <div class="pol-conta-ex">
          <strong>Exemplo:</strong> se do 1º cliente até o CD são 100 km,
          contabilizamos <strong>100 km de ida + 100 km de volta = 200 km rodados</strong>.
          O pagamento sai da faixa de 200 km da tabela.
        </div>
      </div>
      <div style="font-size:13.5px;color:var(--txt-sec);line-height:1.75;margin-top:12px">
        Depois de identificar o KM total rodado, aplicamos o valor correspondente à faixa prevista
        na tabela e cruzamos com o <strong style="color:var(--txt)">perfil do veículo</strong>.
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button class="btn primario sm" onclick="abrirTabelaFrete('geral')">📊 Tabela · demais regiões</button>
        <button class="btn outline sm" onclick="abrirTabelaFrete('mg')">📊 Tabela · Minas Gerais</button>
      </div>
    </div>

    <div class="bloco">
      <div class="bloco-titulo">💳 Forma de pagamento</div>
      <div style="font-size:13.5px;color:var(--txt-sec);line-height:1.75">
        Pagamento feito via <strong style="color:var(--txt)">cartão PAGBEM VISA</strong>, de forma
        <strong style="color:var(--txt)">quinzenal</strong>, com fechamento no dia 05 ou dia 20,
        podendo optar por adiantamento de 80% semanal.<br>
        <strong style="color:#C23A5C">O adiantamento semanal é opcional</strong>, podendo ser
        solicitado de acordo com o perfil do freteiro.
      </div>
    </div>

    ${blocoFluxoPagamento('first')}
    ${blocoDocumentacao('first')}
    ${blocoAntt()}
    <div class="pol-fim">Obrigado pela parceria!</div>`;
}

// Troca horizontal entre duas telas dentro da mesma seção (fade + translateX)
function trocarTelaHorizontal(elSai, elEntra, direcao) {
  const dir = direcao === 'voltar' ? -1 : 1;
  if (!window.gsap) { elSai.style.display = 'none'; elEntra.style.display = ''; return; }
  gsap.to(elSai, { opacity: 0, x: -24 * dir, duration: .22, ease: 'power1.in', onComplete: () => {
    elSai.style.display = 'none';
    elSai.style.transform = ''; elSai.style.opacity = '';
    elEntra.style.display = '';
    gsap.fromTo(elEntra, { opacity: 0, x: 32 * dir }, { opacity: 1, x: 0, duration: .4, ease: 'power2.out' });
  }});
}


// ── ANIMAÇÕES DE SCROLL REUTILIZÁVEIS (GSAP + ScrollTrigger) ──
let stGenericos = [];

// ── SLIDE STORY — imagem+texto fixos na tela, trocando conforme o scroll ──
// cenas: [{ imagem, numero, titulo, texto }]. Gera o HTML e ancora a animação.
// ── SLIDE STORY — carrossel automático (sem travar o scroll, sem voltar ao subir) ──
// cenas: [{ imagem, numero, titulo, texto }]. Avança sozinho; pausa ao passar o mouse.
function criarSlideStory(containerId, cenas, modo) {
  const container = document.getElementById(containerId);
  if (!container || !cenas || !cenas.length) return;
  if (container._slideStoryInterval) clearInterval(container._slideStoryInterval);

  container.innerHTML = `
    <div class="slide-story-pin${modo === 'slide' ? ' modo-slide' : ''}">
      ${cenas.map((c, i) => `
        <div class="slide-story-cena${i === 0 ? ' ativa' : ''}" data-idx="${i}" style="opacity:${i === 0 ? 1 : 0}">
          <img src="${c.imagem}" alt="${esc(c.titulo)}">
          <div class="slide-story-overlay">
            ${c.numero ? `<div class="slide-story-num">${esc(c.numero)}</div>` : ''}
            <div class="slide-story-titulo">${esc(c.titulo)}</div>
            <div class="slide-story-texto">${esc(c.texto)}</div>
          </div>
        </div>`).join('')}
    </div>
    <div class="slide-story-dots">${cenas.map((_, i) => `<div class="slide-story-dot${i === 0 ? ' ativo' : ''}" data-i="${i}"></div>`).join('')}</div>`;

  const cenaEls = container.querySelectorAll('.slide-story-cena');
  const dotEls  = container.querySelectorAll('.slide-story-dot');
  if (!cenaEls.length) return;

  let idxAtual = 0;
  let intervalId = null;

  function irPara(idx) {
    cenaEls[idxAtual]?.classList.remove('ativa');
    if (cenaEls[idxAtual]) cenaEls[idxAtual].style.opacity = '0';
    dotEls[idxAtual]?.classList.remove('ativo');
    idxAtual = idx;
    cenaEls[idxAtual]?.classList.add('ativa');
    if (cenaEls[idxAtual]) cenaEls[idxAtual].style.opacity = '1';
    dotEls[idxAtual]?.classList.add('ativo');
  }
  function avancar() { irPara((idxAtual + 1) % cenaEls.length); }
  function iniciarAutoPlay() { if (!intervalId && cenaEls.length > 1) { intervalId = setInterval(avancar, 4000); container._slideStoryInterval = intervalId; } }
  function pararAutoPlay() { clearInterval(intervalId); intervalId = null; }

  dotEls.forEach(d => d.addEventListener('click', () => { pararAutoPlay(); irPara(parseInt(d.dataset.i)); iniciarAutoPlay(); }));
  container.addEventListener('mouseenter', pararAutoPlay);
  container.addEventListener('mouseleave', iniciarAutoPlay);

  // Passa sozinho, sem depender de detectar scroll/posição na tela
  iniciarAutoPlay();
}

function animarItensTimeline(containerSelector) {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  requestAnimationFrame(() => {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    container.querySelectorAll('.timeline-item').forEach(item => {
      gsap.set(item, { opacity: 0, x: -30 });
      stGenericos.push(ScrollTrigger.create({
        trigger: item, start: 'top 85%', once: true,
        onEnter: () => gsap.to(item, { opacity: 1, x: 0, duration: .6, ease: 'power2.out' }),
      }));
    });
    ScrollTrigger.refresh();
  });
}
function animarModulosGrid(gridId) {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  requestAnimationFrame(() => {
    const grid = document.getElementById(gridId || 'grid-modulos-treinamento');
    if (!grid) return;
    const cards = grid.querySelectorAll('.modulo-card');
    if (!cards.length) return;

    cards.forEach(card => {
      const img = card.querySelector('img');
      const num = card.querySelector('.modulo-card-num');
      const titulo = card.querySelector('.modulo-card-titulo');
      const sub = card.querySelector('.modulo-card-sub');
      gsap.set(card, { opacity: 0, y: 32 });
      if (img) gsap.set(img, { scale: 1.18 });
      if (num) gsap.set(num, { opacity: 0, scale: .3 });
      if (titulo) gsap.set(titulo, { opacity: 0, y: 14 });
      if (sub) gsap.set(sub, { opacity: 0, y: 14 });
    });

    stGenericos.push(ScrollTrigger.create({
      trigger: grid, start: 'top 90%', once: true,
      onEnter: () => {
        cards.forEach((card, i) => {
          const img = card.querySelector('img');
          const num = card.querySelector('.modulo-card-num');
          const titulo = card.querySelector('.modulo-card-titulo');
          const sub = card.querySelector('.modulo-card-sub');
          const tl = gsap.timeline({ delay: i * .12 });
          tl.to(card, { opacity: 1, y: 0, duration: .5, ease: 'power2.out' });
          if (img) tl.to(img, { scale: 1, duration: .7, ease: 'power2.out' }, '<');
          if (num) tl.to(num, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2)' }, '-=.3');
          if (titulo) tl.to(titulo, { opacity: 1, y: 0, duration: .35, ease: 'power2.out' }, '-=.2');
          if (sub) tl.to(sub, { opacity: 1, y: 0, duration: .35, ease: 'power2.out' }, '-=.2');
        });
      },
    }));
    ScrollTrigger.refresh();
  });
}
// ── VISUALIZADOR DE SLIDES (Treinamentos / Política de Valores) ───
const MODULOS_TREINAMENTO = [
  { id: 'inicio',    titulo: 'Início de Operação',          desc: 'Login, entrada no CD e carregamento', slides: 8 },
  { id: 'epis',      titulo: 'EPIs Obrigatórios',            desc: 'Equipamentos de segurança',           slides: 7 },
  { id: 'patio',     titulo: 'Pátio Seguro',                 desc: 'Regras de acesso à operação',         slides: 6 },
  { id: 'pnr',       titulo: 'PNR — Paguei e Não Recebi',    desc: 'Como evitar descontos',                slides: 9 },
  { id: 'extravios', titulo: 'Extravios e BPP',              desc: 'Potencial extravio de pacotes',       slides: 8 },
];

// ── ALERTA: comprovante do treinamento externo (App Logistic) ──
async function carregarStatusTreinoLogistic() {
  const el = document.getElementById('bloco-foto-treino-logistic');
  if (!el) return;
  try {
    const m = await API.motorista(S.user.id);
    const { comprovante } = await API.progressoTreinamento().catch(() => ({}));
    const situacao = comprovante?.treino_logistic_status || 'nao_enviado';

    // Reprovado volta ao formulário de envio, com o motivo à vista — senão o
    // motorista fica olhando "enviado" sem saber que precisa mandar de novo.
    if (m.foto_treinamento_enviada_em && situacao !== 'reprovado') {
      const rot = situacao === 'aprovado'
        ? { ic: 'check-circle-2', cor: 'var(--brand-green)', txt: 'Comprovante aprovado' }
        : { ic: 'clock',          cor: 'var(--laranja)',     txt: 'Comprovante enviado — aguardando validação' };
      el.innerHTML = `
        <div style="display:flex;gap:10px;align-items:center">
          <i data-lucide="${rot.ic}" style="width:18px;height:18px;color:${rot.cor};flex-shrink:0"></i>
          <div style="font-size:12.5px;color:var(--txt)">
            ${rot.txt}<br>
            <span style="color:var(--txt-sec)">Enviado em ${fDataH(m.foto_treinamento_enviada_em)}</span>
          </div>
          ${urlSegura(m.foto_treinamento_logistic) ? `<img src="${urlSegura(m.foto_treinamento_logistic)}" style="width:44px;height:44px;object-fit:cover;border-radius:6px;margin-left:auto;cursor:pointer" onclick="abrirLightbox('${jsStr(urlSegura(m.foto_treinamento_logistic))}')">` : ''}
        </div>`;
      if (window.lucide) lucide.createIcons();
    } else {
      const aviso = situacao === 'reprovado' && comprovante?.treino_logistic_obs
        ? `<div class="alerta erro" style="margin-bottom:10px">
             ❌ <strong>Comprovante reprovado.</strong><br>${esc(comprovante.treino_logistic_obs)}<br>
             <span style="font-size:12px">Corrija e envie novamente.</span>
           </div>`
        : '';
      el.innerHTML = aviso + `
        <div class="upload-drop" id="drop-treino-logistic" onclick="document.getElementById('treino-logistic-input').click()">
          <input type="file" id="treino-logistic-input" accept="image/*" onchange="prepararFotoTreinoLogistic(this)" style="display:none">
          <i data-lucide="camera"></i>
          <div class="upload-drop-txt" id="treino-logistic-nome">Clique ou arraste a foto do comprovante</div>
        </div>
        <button class="btn sm" style="background:var(--verm-fundo);color:#fff;margin-top:10px" onclick="enviarFotoTreinoLogistic()" id="btn-enviar-treino-logistic" disabled>Enviar comprovante</button>
        <div id="treino-logistic-erro" class="alerta erro" style="display:none;margin-top:10px"></div>`;
      configurarDropzone('drop-treino-logistic', 'treino-logistic-input');
    }
  } catch (e) { /* segue sem bloquear a tela de treinamentos */ }
}

let fotoTreinoLogisticAtual = null;
async function prepararFotoTreinoLogistic(input) {
  const r = await receberArquivo(input, { rotulo: 'Comprovante',
    idNome: 'treino-logistic-nome', idDrop: 'drop-treino-logistic' });
  fotoTreinoLogisticAtual = r ? r.dados : null;
  document.getElementById('btn-enviar-treino-logistic').disabled = !r;
}
async function enviarFotoTreinoLogistic() {
  const erroEl = document.getElementById('treino-logistic-erro');
  erroEl.style.display = 'none';
  if (!fotoTreinoLogisticAtual) {
    erroEl.textContent = 'Envie a foto do comprovante.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.enviarFotoTreinamentoLogistic(S.user.id, fotoTreinoLogisticAtual);
    fotoTreinoLogisticAtual = null;
    toast('ok', 'Comprovante enviado!');
    carregarStatusTreinoLogistic();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

async function carregarModulosTreinamento() {
  const grid = document.getElementById('grid-modulos-treinamento');
  const progEl = document.getElementById('treino-progresso-mot');
  if (!grid) return;

  let vistos = [];
  try {
    const p = await API.progressoTreinamento();
    vistos = p.modulos_vistos || [];
  } catch (e) { /* segue sem progresso se a chamada falhar */ }

  const pct = Math.round((vistos.length / MODULOS_TREINAMENTO.length) * 100);
  if (progEl) {
    progEl.innerHTML = `
      <div class="treino-progresso-barra">
        <div class="treino-progresso-topo">
          <div>
            <div style="font-weight:700;font-size:14px">${pct === 100 ? '🎉 Treinamento completo!' : 'Seu progresso'}</div>
            <div style="font-size:12px;color:var(--txt-sec)">${vistos.length} de ${MODULOS_TREINAMENTO.length} módulos vistos</div>
          </div>
          <div class="treino-progresso-pct">${pct}%</div>
        </div>
        <div class="treino-progresso-trilha"><div class="treino-progresso-preenchido" style="width:${pct}%"></div></div>
      </div>`;
  }

  grid.innerHTML = MODULOS_TREINAMENTO.map((m, i) => {
    const visto = vistos.includes(m.id);
    return `
    <div class="modulo-card" onclick="abrirSlideViewerModulo('${m.id}', ${m.slides}, '${esc(m.titulo)}')">
      ${visto ? '<div class="modulo-card-check"><i data-lucide="check"></i></div>' : ''}
      <img src="/img/slides/${m.id}-2.jpg" alt="${esc(m.titulo)}" loading="lazy">
      <div class="modulo-card-num">${i + 1}</div>
      <div class="modulo-card-overlay">
        <div class="modulo-card-titulo">${esc(m.titulo)}</div>
        <div class="modulo-card-sub"><i data-lucide="presentation"></i> ${m.slides} slides · ${esc(m.desc)}</div>
      </div>
    </div>`;
  }).join('');
}

let slideState = { imagens: [], atual: 0 };

function abrirSlideViewerModulo(id, total, titulo) {
  const imagens = [];
  for (let i = 1; i <= total; i++) imagens.push(`/img/slides/${id}-${i}.jpg`);
  abrirSlideViewerGenerico(imagens, titulo);
  if (S.user?.perfil === 'motorista') {
    API.marcarModuloVisto(id).then(() => carregarModulosTreinamento()).catch(() => {});
  }
}
function abrirSlideViewerGenerico(imagens, titulo) {
  slideState = { imagens, atual: 0 };
  document.getElementById('sv-titulo').textContent = titulo;
  document.getElementById('sv-dots').innerHTML = imagens.map((_, i) =>
    `<button class="slide-dot" onclick="irParaSlide(${i})" aria-label="Slide ${i + 1}"></button>`).join('');
  renderSlideAtual();
  document.getElementById('slide-viewer-overlay').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}
function renderSlideAtual(direcao) {
  const img = document.getElementById('sv-img');
  const trocar = () => {
    img.src = slideState.imagens[slideState.atual];
    document.getElementById('sv-contador').textContent = `${slideState.atual + 1} / ${slideState.imagens.length}`;
    document.getElementById('sv-prev').disabled = slideState.atual === 0;
    document.getElementById('sv-next').disabled = slideState.atual === slideState.imagens.length - 1;
    document.querySelectorAll('#sv-dots .slide-dot').forEach((d, i) => d.classList.toggle('ativo', i === slideState.atual));
  };
  if (window.gsap && direcao) {
    gsap.to(img, { opacity: 0, xPercent: direcao === 'next' ? -6 : 6, duration: .18, ease: 'power1.in', onComplete: () => {
      trocar();
      gsap.fromTo(img, { opacity: 0, xPercent: direcao === 'next' ? 6 : -6 }, { opacity: 1, xPercent: 0, duration: .32, ease: 'power2.out' });
    }});
  } else {
    trocar();
  }
}
function slideProximo()   { if (slideState.atual < slideState.imagens.length - 1) { slideState.atual++; renderSlideAtual('next'); } }
function slideAnterior()  { if (slideState.atual > 0) { slideState.atual--; renderSlideAtual('prev'); } }
function irParaSlide(i)   { const dir = i > slideState.atual ? 'next' : 'prev'; slideState.atual = i; renderSlideAtual(dir); }
function fecharSlideViewer() {
  document.getElementById('slide-viewer-overlay').style.display = 'none';
  document.body.style.overflow = '';
}

// ── GALERIA DE FOTOS + LIGHTBOX (Sobre a Empresa) ──────────
const GALERIA_EMPRESA = [
  { src: 'frota-mercedes',              alt: 'Frota Mercedes-Benz imediato nexway' },
  { src: 'caminhao-estrada',            alt: 'Caminhão imediato transportes na estrada' },
  { src: 'frota-imediato-transportes',  alt: 'Frota imediato transportes' },
  { src: 'centro-distribuicao',         alt: 'Centro de distribuição' },
  { src: 'equipe-uberlandia',           alt: 'Equipe em Uberlândia' },
];
function carregarGaleriaEmpresa() {
  const grid = document.getElementById('empresa-galeria');
  if (!grid) return;
  grid.innerHTML = GALERIA_EMPRESA.map(f => `
    <div class="empresa-galeria-item" onclick="abrirLightbox('/img/empresa/${f.src}.jpg')">
      <img src="/img/empresa/${f.src}.jpg" alt="${esc(f.alt)}" loading="lazy">
    </div>`).join('');
  iniciarParalaxeImagens('#empresa-galeria img');
}

// Paralaxe sutil: a imagem se desloca um pouco mais devagar/rápido que o scroll dentro do seu quadro
function iniciarParalaxeImagens(seletor) {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  requestAnimationFrame(() => {
    document.querySelectorAll(seletor).forEach(img => {
      gsap.set(img, { scale: 1.18 });
      stGenericos.push(ScrollTrigger.create({
        trigger: img, start: 'top bottom', end: 'bottom top', scrub: .8,
        onUpdate: self => gsap.set(img, { yPercent: (self.progress - .5) * 14 }),
      }));
    });
    ScrollTrigger.refresh();
  });
}

// Paralaxe das formas decorativas de fundo (drift leve ao rolar)
function iniciarParalaxeDecorativa(secaoId) {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  requestAnimationFrame(() => {
    const secao = document.getElementById(secaoId);
    if (!secao) return;
    secao.querySelectorAll('.decor-blob').forEach((blob, i) => {
      const velocidade = i % 2 === 0 ? .18 : -.14;
      stGenericos.push(ScrollTrigger.create({
        trigger: secao, start: 'top bottom', end: 'bottom top', scrub: .8,
        onUpdate: self => gsap.set(blob, { y: self.progress * 260 * velocidade, rotate: self.progress * 20 * velocidade }),
      }));
    });
  });
}

function abrirLightbox(src) {
  document.getElementById('lightbox-img').src = src;
  document.getElementById('lightbox-overlay').style.display = 'flex';
  document.body.style.overflow = 'hidden';
}
function fecharLightbox() {
  document.getElementById('lightbox-overlay').style.display = 'none';
  document.body.style.overflow = '';
}

document.addEventListener('keydown', e => {
  if (document.getElementById('slide-viewer-overlay')?.style.display === 'flex') {
    if (e.key === 'ArrowRight') slideProximo();
    if (e.key === 'ArrowLeft')  slideAnterior();
    if (e.key === 'Escape')     fecharSlideViewer();
  }
  if (document.getElementById('lightbox-overlay')?.style.display === 'flex' && e.key === 'Escape') {
    fecharLightbox();
  }
});

// ── SOBRE A EMPRESA — layout especial (timeline + cards Propósito/Missão/Visão) ──
async function carregarSobreEmpresa() {
  carregarGaleriaEmpresa();
  const el = document.getElementById('sobre-empresa-conteudo');
  el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    const { valor } = await API.conteudo('sobre_empresa');
    if (!valor || !valor.trim()) { el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Nenhum conteúdo publicado ainda.</p>'; return; }

    const blocos = valor.split(/\n\n\n+/).map(b => b.trim()).filter(Boolean);
    // Formato esperado: 0=título, 1=história(intro), 2=história(linha do tempo), 3=Propósito, 4=Missão, 5=Visão, 6=#SOUIN, 7=Valores
    if (blocos.length < 8) {
      // Estrutura não reconhecida (texto editado livremente) → cai para o layout de timeline genérico
      const parsed = parseConteudoTimeline(valor);
      el.innerHTML = parsed ? renderTimelineHTML(parsed) : `<div style="white-space:pre-line;font-size:13.5px;color:var(--txt-sec);line-height:1.7">${esc(valor)}</div>`;
      return;
    }

    const linhaHist = blocos[1].split('\n').filter(l => l.trim());
    const introHistoria = linhaHist.slice(1).join(' ');

    const marcos = blocos[2].split(/\n\n+/).map(g => g.trim()).filter(Boolean).map(g => {
      const nl = g.indexOf('\n');
      const titulo = (nl === -1 ? g : g.slice(0, nl)).trim();
      const corpo = (nl === -1 ? '' : g.slice(nl)).trim();
      const md = titulo.match(/^(\d{4}(?:\s*[-–—]\s*\d{4})?)\s*[-–—]?\s*(.*)$/);
      return md
        ? { data: md[1], titulo: md[2] || titulo, corpo }
        : { data: '', titulo, corpo };
    });

    const extrairCorpo = bloco => bloco.split('\n').slice(2).join(' ').trim();
    const proposito = extrairCorpo(blocos[3]);
    const missao     = extrairCorpo(blocos[4]);
    const visao      = extrairCorpo(blocos[5]);
    const souin       = extrairCorpo(blocos[6]);
    const valoresRaw  = blocos[7].split('\n').slice(2).filter(l => l.trim());
    const valores = valoresRaw.map(l => {
      const limpo = l.replace(/^•\s*/, '');
      const [titulo, ...resto] = limpo.split(/\s[-–—]\s/);
      return { titulo: titulo.trim(), txt: resto.join(' — ').trim() };
    });

    const iconesValores = ['heart-pulse','users','sparkles','trending-up','scale','feather','lightbulb','shield-check','leaf'];

    el.innerHTML = `
      <div class="grid-destaque">
        <div class="card-destaque">
          <div class="card-destaque-ic"><i data-lucide="compass"></i></div>
          <div class="card-destaque-titulo">Propósito</div>
          <div class="card-destaque-txt">${esc(proposito)}</div>
        </div>
        <div class="card-destaque">
          <div class="card-destaque-ic"><i data-lucide="target"></i></div>
          <div class="card-destaque-titulo">Missão</div>
          <div class="card-destaque-txt">${esc(missao)}</div>
        </div>
        <div class="card-destaque">
          <div class="card-destaque-ic"><i data-lucide="telescope"></i></div>
          <div class="card-destaque-titulo">Visão</div>
          <div class="card-destaque-txt">${esc(visao)}</div>
        </div>
      </div>

      <div class="bloco-titulo" style="margin-top:8px">#SOUIN — Nossa Identidade</div>
      <div class="quote-block">${esc(souin)}</div>

      <div class="bloco-titulo">Nossos Valores</div>
      <div class="grid-valores">
        ${valores.map((v, i) => `
          <div class="valor-card">
            <div class="valor-card-ic"><i data-lucide="${iconesValores[i % iconesValores.length]}"></i></div>
            <div><div class="valor-card-titulo">${esc(v.titulo)}</div><div class="valor-card-txt">${esc(v.txt)}</div></div>
          </div>`).join('')}
      </div>`;

    // Sequência única: começa com "Quem Somos Nós" e flui pelos marcos da história
    const cenasEmpresa = [
      { imagem: '/img/empresa/frota-eletrica-ambev.jpg', numero: 'Quem somos', titulo: 'imediato nexway', texto: introHistoria },
      ...marcos.map((m, i) => ({
        imagem: `/img/empresa/${GALERIA_EMPRESA[i % GALERIA_EMPRESA.length].src}.jpg`,
        numero: m.data || '',
        titulo: m.titulo,
        texto: m.corpo,
      })),
    ];
    criarSlideStory('story-empresa', cenasEmpresa);
  } catch (e) {
    el.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  } finally {
    iniciarAnimacoesSobreEmpresa();
  }
}

// ── ANIMAÇÕES DE SCROLL (GSAP + ScrollTrigger) — Sobre a Empresa ──
let stSobreEmpresa = [];
function iniciarAnimacoesSobreEmpresa() {
  if (!window.gsap || !window.ScrollTrigger) return; // biblioteca não carregou — página funciona normal, sem animação
  gsap.registerPlugin(ScrollTrigger);

  stSobreEmpresa.forEach(t => t.kill());
  stSobreEmpresa = [];
  iniciarParalaxeDecorativa('s-sobre-empresa');

  requestAnimationFrame(() => {
    const secao = document.getElementById('s-sobre-empresa');
    if (!secao) return;

    // 1. Hero — entra suave e ganha um efeito sutil de profundidade ao rolar
    const hero = secao.querySelector('.empresa-hero');
    if (hero) {
      gsap.set(hero, { opacity: 0, y: 30 });
      stSobreEmpresa.push(ScrollTrigger.create({
        trigger: hero, start: 'top 85%', once: true,
        onEnter: () => gsap.to(hero, { opacity: 1, y: 0, duration: .7, ease: 'power2.out' }),
      }));
      const img = hero.querySelector('img');
      if (img) {
        stSobreEmpresa.push(ScrollTrigger.create({
          trigger: hero, start: 'top top', end: 'bottom top', scrub: .6,
          onUpdate: self => gsap.set(img, { yPercent: self.progress * 12 }),
        }));
      }
    }

    // 2. Selos — sobem em cascata e os números contam
    const selos = secao.querySelectorAll('.empresa-selo');
    if (selos.length) {
      gsap.set(selos, { opacity: 0, y: 24, scale: .92 });
      stSobreEmpresa.push(ScrollTrigger.create({
        trigger: '.empresa-selos', start: 'top 88%', once: true,
        onEnter: () => {
          gsap.to(selos, { opacity: 1, y: 0, scale: 1, duration: .55, stagger: .1, ease: 'back.out(1.6)' });
          selos.forEach(s => {
            const numEl = s.querySelector('.empresa-selo-num');
            const m = numEl?.textContent.trim().match(/^\d+/);
            if (!m) return;
            const alvo = parseInt(m[0]), sufixo = numEl.textContent.trim().slice(m[0].length);
            const obj = { v: 0 };
            gsap.to(obj, { v: alvo, duration: 1.1, delay: .15, ease: 'power1.out',
              onUpdate: () => numEl.textContent = Math.round(obj.v) + sufixo });
          });
        }
      }));
    }

    // 3. Galeria — cascata
    const galeria = secao.querySelectorAll('.empresa-galeria-item');
    if (galeria.length) {
      gsap.set(galeria, { opacity: 0, y: 24 });
      stSobreEmpresa.push(ScrollTrigger.create({
        trigger: '.empresa-galeria', start: 'top 88%', once: true,
        onEnter: () => gsap.to(galeria, { opacity: 1, y: 0, duration: .5, stagger: .08, ease: 'power2.out' }),
      }));
    }

    // 4. Timeline — cada marco desliza da esquerda ao entrar na tela
    secao.querySelectorAll('.timeline-item').forEach(item => {
      gsap.set(item, { opacity: 0, x: -30 });
      stSobreEmpresa.push(ScrollTrigger.create({
        trigger: item, start: 'top 85%', once: true,
        onEnter: () => gsap.to(item, { opacity: 1, x: 0, duration: .6, ease: 'power2.out' }),
      }));
    });

    // 5. Cards Propósito / Missão / Visão — cascata
    const destaques = secao.querySelectorAll('.card-destaque');
    if (destaques.length) {
      gsap.set(destaques, { opacity: 0, y: 30, scale: .94 });
      stSobreEmpresa.push(ScrollTrigger.create({
        trigger: '.grid-destaque', start: 'top 85%', once: true,
        onEnter: () => gsap.to(destaques, { opacity: 1, y: 0, scale: 1, duration: .6, stagger: .12, ease: 'back.out(1.4)' }),
      }));
    }

    // 6. Citação #SOUIN + grade de valores
    const quote = secao.querySelector('.quote-block');
    if (quote) {
      gsap.set(quote, { opacity: 0, y: 20 });
      stSobreEmpresa.push(ScrollTrigger.create({
        trigger: quote, start: 'top 88%', once: true,
        onEnter: () => gsap.to(quote, { opacity: 1, y: 0, duration: .5 }),
      }));
    }
    const valorCards = secao.querySelectorAll('.valor-card');
    if (valorCards.length) {
      gsap.set(valorCards, { opacity: 0, y: 20 });
      stSobreEmpresa.push(ScrollTrigger.create({
        trigger: '.grid-valores', start: 'top 90%', once: true,
        onEnter: () => gsap.to(valorCards, { opacity: 1, y: 0, duration: .45, stagger: .06 }),
      }));
    }

    ScrollTrigger.refresh();
    setTimeout(() => ScrollTrigger.refresh(), 500); // reajusta após as imagens carregarem
  });
}

// ── CARTÕES (motorista vê o status do próprio) ─────────────
const lCartao = s => ({ nao_iniciado:'Não iniciado', em_envio:'Em processo de envio', em_analise:'Em análise', enviado:'Enviado' }[s] || s);

async function carregarCartaoMot() {
  const el = document.getElementById('cartao-mot-conteudo');
  el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Carregando…</p>';
  try {
    const { status_cartao, obs_cartao, cartao_foto_frente, cartao_confirmado_em,
            cartao_foto_status, cartao_foto_obs } = await API.meuCartao(S.user.id);
    const etapas = ['nao_iniciado', 'em_analise', 'em_envio', 'enviado'];
    const idxAtual = etapas.indexOf(status_cartao);

    const passos = `<div style="display:flex;align-items:center;gap:6px;margin:14px 0 18px">
        ${etapas.map((et, i) => `
          <div style="flex:1;text-align:center">
            <div style="width:30px;height:30px;border-radius:50%;margin:0 auto 6px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;
              background:${i<=idxAtual?'var(--brand-green)':'var(--surface)'};color:${i<=idxAtual?'#fff':'var(--txt-muted)'};border:1px solid ${i<=idxAtual?'var(--brand-green)':'var(--border)'}">${i<idxAtual?'✓':i+1}</div>
            <div style="font-size:10.5px;color:${i<=idxAtual?'var(--txt)':'var(--txt-sec)'};font-weight:${i===idxAtual?'700':'400'}">${lCartao(et)}</div>
          </div>
          ${i < etapas.length-1 ? `<div style="flex:0 0 20px;height:2px;background:${i<idxAtual?'var(--brand-green)':'var(--border)'};margin-bottom:20px"></div>` : ''}
        `).join('')}
      </div>`;

    let blocoConfirmacao = '';
    // Foto reprovada volta ao formulário, com o motivo à vista.
    const fotoReprovada = cartao_foto_status === 'reprovado';

    if (status_cartao === 'enviado' && cartao_confirmado_em && !fotoReprovada) {
      const aprovada = cartao_foto_status === 'aprovado';
      blocoConfirmacao = `
        <div class="alerta ${aprovada ? 'ok' : 'aviso'}" style="display:flex;gap:12px;align-items:center;margin-top:10px">
          <i data-lucide="${aprovada ? 'check-circle-2' : 'clock'}" style="width:20px;height:20px;flex-shrink:0"></i>
          <div>
            <div style="font-weight:700">${aprovada ? 'Recebimento confirmado!' : 'Foto enviada — aguardando validação'}</div>
            <div style="font-size:12px">Enviada em ${fDataH(cartao_confirmado_em)}</div>
          </div>
          ${urlSegura(cartao_foto_frente) ? `<img src="${urlSegura(cartao_foto_frente)}" style="width:56px;height:36px;object-fit:cover;border-radius:6px;margin-left:auto;cursor:pointer" onclick="abrirLightbox('${jsStr(urlSegura(cartao_foto_frente))}')">` : ''}
        </div>`;
    } else if (status_cartao === 'enviado') {
      blocoConfirmacao = `
        <div class="bloco" style="margin-top:14px;border-left:3px solid var(--brand-green)">
          <div class="bloco-titulo">📬 Você recebeu o cartão?</div>
          ${fotoReprovada && cartao_foto_obs ? `<div class="alerta erro" style="margin-bottom:10px">
            ❌ <strong>Foto reprovada.</strong><br>${esc(cartao_foto_obs)}<br>
            <span style="font-size:12px">Envie uma nova foto.</span></div>` : ''}
          <p style="font-size:12.5px;color:var(--txt-sec);margin-bottom:10px">Confirme o recebimento enviando uma foto da <strong>frente do cartão</strong>.</p>
          <div class="upload-drop" id="drop-cartao-foto" onclick="document.getElementById('cartao-foto-input').click()">
            <input type="file" id="cartao-foto-input" accept="image/*" onchange="prepararFotoCartao(this)" style="display:none">
            <i data-lucide="camera"></i>
            <div class="upload-drop-txt" id="cartao-foto-nome">Clique ou arraste a foto da frente do cartão</div>
          </div>
          <button class="btn primario sm" style="margin-top:12px" onclick="confirmarRecebimentoCartao()" id="btn-confirmar-cartao" disabled>✅ Confirmar recebimento</button>
          <div id="cartao-foto-erro" class="alerta erro" style="display:none;margin-top:10px"></div>
        </div>`;
    }

    el.innerHTML = `
      <span class="badge ${status_cartao}" style="margin-bottom:8px">${lCartao(status_cartao)}</span>
      ${passos}
      <div style="display:flex;gap:10px;align-items:flex-start;background:var(--verde-dim);border-left:3px solid var(--brand-green);border-radius:0 var(--rs) var(--rs) 0;padding:12px 14px;margin-bottom:4px">
        <i data-lucide="clock" style="width:16px;height:16px;color:var(--verde-txt);flex-shrink:0;margin-top:1px"></i>
        <div style="font-size:12.5px;color:var(--txt);line-height:1.5">O prazo para receber o cartão é de no máximo <strong>10 dias</strong>. Em caso de imprevisto, você será notificado.</div>
      </div>
      ${obs_cartao ? `<div class="alerta ok" style="margin-top:10px">${esc(obs_cartao)}</div>` : ''}
      ${blocoConfirmacao}
      <p style="font-size:12px;color:var(--txt-sec);margin-top:14px">Em caso de dúvida sobre o processo do seu cartão, fale com o administrador pela aba Dúvidas ou Feedbacks.</p>`;

    configurarDropzone('drop-cartao-foto', 'cartao-foto-input');
  } catch (e) {
    el.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

let fotoCartaoAtual = null;
async function prepararFotoCartao(input) {
  const r = await receberArquivo(input, { rotulo: 'Foto do cartão',
    idNome: 'cartao-foto-nome', idDrop: 'drop-cartao-foto' });
  fotoCartaoAtual = r ? r.dados : null;
  document.getElementById('btn-confirmar-cartao').disabled = !r;
}

async function confirmarRecebimentoCartao() {
  const erroEl = document.getElementById('cartao-foto-erro');
  erroEl.style.display = 'none';
  if (!fotoCartaoAtual) {
    erroEl.textContent = 'Envie a foto da frente do cartão para confirmar.';
    erroEl.style.display = '';
    return;
  }
  try {
    await API.confirmarCartao(S.user.id, fotoCartaoAtual);
    fotoCartaoAtual = null;
    toast('ok', 'Recebimento confirmado!');
    carregarCartaoMot();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

// ── TREINAMENTOS (admin — progresso de cada motorista) ─────
let treinamentosAdminCache = [];
async function carregarTreinamentosAdmin() {
  const lista = document.getElementById('lista-treinamentos-admin');
  lista.innerHTML = loading();
  pStart();
  try {
    treinamentosAdminCache = await API.progressoTreinamentoTodos();
    document.getElementById('busca-treino-admin').value = '';
    renderTreinamentosAdmin(treinamentosAdminCache);
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}
function filtrarTreinamentosAdmin() {
  // Busca sem acento e aceitando CPF/telefone com ou sem pontuação.
  const termo = normalizar(v('busca-treino-admin').value);
  const filtrados = termo
    ? treinamentosAdminCache.filter(m => casaBusca(m, termo))
    : treinamentosAdminCache;
  renderTreinamentosAdmin(filtrados, termo);
}
function renderTreinamentosAdmin(dados, termo = '') {
  const lista = document.getElementById('lista-treinamentos-admin');
  if (!dados.length) {
    lista.innerHTML = termo
      ? vazio('🔍', 'Nenhum motorista com esse nome ou CPF.')
      : vazio('🎓', 'Nenhum motorista cadastrado ainda.');
    return;
  }
  lista.innerHTML = dados.map(m => {
    const total = m.total_modulos || 5;
    const pct = Math.min(100, Math.round((m.modulos_vistos / total) * 100));
    return `
      <div class="card ${m.completo ? 'aprovado' : ''}">
        <div class="card-h">
          <div>
            <div class="card-nome">👤 ${esc(m.nome)}</div>
            <div class="card-sub">CPF ${fCpf(m.cpf)}${m.telefone ? ' · ' + esc(fTel(m.telefone)) : ''}</div>
          </div>
          <span class="badge ${m.completo ? 'aprovado' : (m.modulos_vistos > 0 ? 'em_analise' : 'pendente')}">${m.completo ? '✅ Completo' : (m.modulos_vistos > 0 ? '🔶 Em andamento' : '⏳ Não iniciado')}</span>
        </div>
        <div class="card-meta" style="margin-top:6px">
          ${m.operacao ? `<span class="tag">🏷️ ${esc(m.operacao)}</span>` : '<span class="tag lar">🏷️ Sem operação</span>'}
          ${m.status !== 'aprovado' ? `<span class="tag lar">${lStatus(m.status)}</span>` : ''}
        </div>
        ${blocoComprovante({
          titulo: 'Comprovante do treinamento no app Logistic',
          foto: m.foto_treinamento_logistic,
          enviadoEm: m.foto_treinamento_enviada_em,
          status: m.treino_logistic_status,
          obs: m.treino_logistic_obs,
          acao: 'avaliarTreinoLogistic',
          id: m.id,
          nome: m.nome,
        })}
        <div style="margin-top:8px">
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--txt-sec);margin-bottom:4px">
            <span>${m.modulos_vistos} de ${total} módulos</span><span style="font-weight:700;color:var(--verde-txt)">${pct}%</span>
          </div>
          <div class="treino-progresso-trilha"><div class="treino-progresso-preenchido" style="width:${pct}%"></div></div>
        </div>
      </div>`;
  }).join('');
}

// ── CARTÕES (admin — lista e atualiza o status de cada motorista) ──
async function carregarCartoesAdmin() {
  const lista = document.getElementById('lista-cartoes-admin');
  lista.innerHTML = loading();
  pStart();
  try {
    const dados = await API.cartoes(S.filtroCartao ? { status: S.filtroCartao } : {});
    if (!dados.length) { lista.innerHTML = vazio('💳','Nenhum motorista encontrado.'); return; }
    lista.innerHTML = dados.map(m => `
      <div class="card">
        <div class="card-h">
          <div><div class="card-nome">👤 ${esc(m.nome)}</div><div class="card-sub">${fCpf(m.cpf)}${m.telefone ? ' · '+esc(fTel(m.telefone)) : ''}</div></div>
          <span class="badge ${m.status_cartao}">${lCartao(m.status_cartao)}</span>
        </div>
        ${m.obs_cartao ? `<div class="card-meta"><span class="tag">${esc(m.obs_cartao)}</span></div>` : ''}
        ${blocoComprovante({
          titulo: 'Foto do cartão recebida',
          foto: m.cartao_foto_frente,
          enviadoEm: m.cartao_confirmado_em,
          status: m.cartao_foto_status,
          obs: m.cartao_foto_obs,
          acao: 'avaliarFotoCartao',
          id: m.id,
          nome: m.nome,
        })}
        <div class="card-meta" style="margin-top:8px">
          <select onchange="atualizarStatusCartaoAdmin('${m.id}', this.value)" style="font-size:12px;padding:6px 8px;border-radius:var(--rx);border:1px solid var(--border);background:var(--surface)">
            <option value="">Mudar status…</option>
            <option value="nao_iniciado" ${m.status_cartao==='nao_iniciado'?'disabled':''}>Não iniciado</option>
            <option value="em_analise" ${m.status_cartao==='em_analise'?'disabled':''}>Em análise</option>
            <option value="em_envio" ${m.status_cartao==='em_envio'?'disabled':''}>Em processo de envio</option>
            <option value="enviado" ${m.status_cartao==='enviado'?'disabled':''}>Enviado</option>
          </select>
          <span class="tag" style="cursor:pointer" data-id="${m.id}" data-status="${m.status_cartao}" data-nome="${esc(m.nome)}" data-obs="${esc(m.obs_cartao||'')}" onclick="abrirObsCartao(this)">✏️ Observação</span>
        </div>
      </div>`).join('');
  } catch (e) { lista.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; }
  finally { pEnd(); }
}

function tabCartoes(btn, status) {
  S.filtroCartao = status;
  btn.closest('.tabs').querySelectorAll('.tab').forEach(t => t.classList.remove('ativo'));
  btn.classList.add('ativo');
  carregarCartoesAdmin();
}

async function atualizarStatusCartaoAdmin(id, status_cartao) {
  if (!status_cartao) return;
  try {
    await API.atualizarCartao(id, { status_cartao });
    toast('ok', 'Status atualizado!');
    carregarCartoesAdmin();
  } catch (e) { toast('erro', e.message); }
}

function abrirObsCartao(el) {
  v('oc-id').value = el.dataset.id;
  v('oc-status').value = el.dataset.status;
  v('oc-texto').value = el.dataset.obs || '';
  document.getElementById('oc-nome-mot').textContent = el.dataset.nome;
  abrirModal('m-obs-cartao');
}

async function salvarObsCartao() {
  try {
    await API.atualizarCartao(v('oc-id').value, { status_cartao: v('oc-status').value, obs_cartao: v('oc-texto').value.trim() });
    fechar('m-obs-cartao');
    toast('ok', 'Observação enviada!');
    carregarCartoesAdmin();
  } catch (e) { toast('erro', e.message); }
}

// ── ESPELHOS DE PAGAMENTO (motorista vê os seus) ───────────
async function carregarEspelhos() {
  const el = document.getElementById('lista-espelhos');
  if (!el) return;
  try {
    const lista = await API.espelhos();
    if (!lista.length) {
      el.innerHTML = '<p style="font-size:13px;color:var(--txt-sec)">Nenhum espelho de pagamento enviado ainda.</p>';
      return;
    }
    el.innerHTML = lista.map(e => `
      <div class="card">
        <div class="card-h">
          <div><div class="card-nome">📄 ${esc(e.titulo)}</div><div class="card-sub">${fData(e.criado_em)} · ${e.tamanho_kb||0} KB</div></div>
          <button class="btn ghost sm" onclick="baixarEspelho('${e.id}','${esc(e.titulo)}')">⬇️ Baixar</button>
        </div>
      </div>`).join('');
  } catch (e) {
    el.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

async function baixarEspelho(id, titulo) {
  try {
    const { arquivo_pdf } = await API.espelhoArquivo(id);
    const a = document.createElement('a');
    a.href = arquivo_pdf;
    a.download = `${titulo}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (e) { toast('erro', e.message); }
}

// ── MEU FATURAMENTO (motorista) ───────────────────────────


// ══════════════════════════════════════════════════════════
//  SEGURANÇA — verificação em duas etapas na própria conta
// ══════════════════════════════════════════════════════════
async function carregarBloco2fa() {
  // O bloco existe em dois lugares: Configurações da equipe e Configurações do
  // motorista. Os dois estão sempre no HTML (um deles apenas escondido), então
  // é preciso preencher AMBOS — pegar só o primeiro deixava a tela do motorista
  // travada em "Carregando…".
  const caixas = ['bloco-2fa', 'bloco-2fa-mot']
    .map(id => document.getElementById(id)).filter(Boolean);
  if (!caixas.length) return;
  try {
    const st = await API.status2fa();
    const html = st.ativo
      ? `<div class="alerta ok" style="margin:0 0 12px">🔐 Verificação em duas etapas <strong>ativa</strong>${st.ativado_em ? ' desde ' + fData(st.ativado_em) : ''}.</div>
         <div class="card-meta" style="margin-bottom:12px">
           <span class="tag ${st.codigos_restantes <= 2 ? 'lar' : ''}">🎟️ ${st.codigos_restantes} código(s) de recuperação restantes</span>
         </div>
         <button class="btn ghost sm" onclick="abrirDesativar2fa()">Desligar duas etapas</button>`
      : `<p style="font-size:13.5px;color:var(--txt-sec);line-height:1.6;margin-bottom:12px">
           Com a verificação ligada, além da senha o sistema pede um código de 6 dígitos que só
           aparece no seu celular. Se alguém descobrir sua senha, ainda assim não entra.
         </p>
         <button class="btn primario sm" onclick="abrirAtivar2fa()">🔐 Ativar verificação em duas etapas</button>`;
    caixas.forEach(c => { c.innerHTML = html; });
  } catch (e) {
    caixas.forEach(c => { c.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`; });
  }
}

async function abrirAtivar2fa() {
  document.getElementById('m2-passo1').style.display = '';
  document.getElementById('m2-passo2').style.display = 'none';
  document.getElementById('m2-erro').style.display = 'none';
  v('m2-codigo').value = '';
  abrirModal('m-2fa');
  try {
    const r = await API.iniciar2fa();
    document.getElementById('m2-qr').src = r.qr;
    document.getElementById('m2-segredo').textContent = r.segredo.replace(/(.{4})/g, '$1 ').trim();
    setTimeout(() => v('m2-codigo').focus(), 120);
  } catch (e) {
    fechar('m-2fa');
    toast('erro', e.message);
  }
}

let codigosRecuperacao = [];
async function ativar2fa() {
  const erroEl = document.getElementById('m2-erro');
  erroEl.style.display = 'none';
  try {
    const r = await API.ativar2fa(v('m2-codigo').value.trim());
    codigosRecuperacao = r.codigos_recuperacao;
    document.getElementById('m2-codigos').innerHTML = codigosRecuperacao.map(c => `<span>${esc(c)}</span>`).join('');
    document.getElementById('m2-passo1').style.display = 'none';
    document.getElementById('m2-passo2').style.display = '';
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}
function copiarCodigosRecuperacao() {
  copiarTexto(
    'Códigos de recuperação — TransLog imediato nexway\n' +
    '(cada um serve uma vez; guarde fora do celular)\n\n' + codigosRecuperacao.join('\n'),
    'Códigos copiados! Guarde num lugar seguro.'
  );
}

function abrirDesativar2fa() {
  limpar(['m2off-senha', 'm2off-codigo']);
  document.getElementById('m2off-erro').style.display = 'none';
  abrirModal('m-2fa-off');
}
async function desativar2fa() {
  const erroEl = document.getElementById('m2off-erro');
  erroEl.style.display = 'none';
  try {
    await API.desativar2fa(v('m2off-senha').value, v('m2off-codigo').value.trim());
    fechar('m-2fa-off');
    toast('ok', 'Verificação em duas etapas desligada.');
    carregarBloco2fa();
  } catch (e) {
    erroEl.textContent = e.message;
    erroEl.style.display = '';
  }
}

// ── Painel de segurança do admin ──────────────────────────
const NOMES_ACAO = {
  login: 'entrou no sistema',
  usuario_criado: 'criou usuário',
  usuario_alterado: 'alterou usuário',
  usuario_excluido: 'excluiu usuário',
  senha_alterada: 'trocou a própria senha',
  senha_redefinida_pelo_admin: 'redefiniu senha de usuário',
  senha_motorista_definida: 'definiu senha de motorista',
  convite_gerado: 'gerou convite',
  motorista_criado: 'cadastrou motorista',
  status_motorista_alterado: 'mudou status de motorista',
  consultou_ficha_motorista: 'abriu ficha de motorista',
  exportou_csv_motoristas: 'exportou a planilha de motoristas',
  '2fa_ativado': 'ativou duas etapas',
  '2fa_desativado': 'desligou duas etapas',
  '2fa_resetado_pelo_admin': 'resetou duas etapas de alguém',
  '2fa_codigo_recuperacao_usado': 'usou código de recuperação',
};

async function carregarPainelSeguranca() {
  const box = document.getElementById('painel-seguranca');
  if (!box || S.user?.perfil !== 'admin') return;
  try {
    const d = await API.painelSeguranca();
    const pct = t => (t.total ? Math.round((t.com2fa / t.total) * 100) : 0);
    box.innerHTML = `
      <div class="card-meta" style="margin-bottom:14px">
        <span class="tag ${d.cripto.ativa ? 'lima' : 'verm'}">
          ${d.cripto.ativa ? '🔒 Dados cifrados (' + esc(d.cripto.algoritmo) + ')' : '⚠️ Dados em texto puro — defina DADOS_SECRET'}
        </span>
        <span class="tag lima">🔑 Senhas em ${esc(d.cripto.senhas)}</span>
        <span class="tag ${pct(d.usuarios) === 100 ? 'lima' : 'lar'}">👤 ${d.usuarios.com2fa}/${d.usuarios.total} usuários com 2FA</span>
        <span class="tag ${pct(d.motoristas) === 100 ? 'lima' : 'lar'}">🚛 ${d.motoristas.com2fa}/${d.motoristas.total} motoristas com 2FA</span>
      </div>
      <div class="bloco-titulo" style="margin-bottom:8px">Últimas ações registradas</div>
      <div style="max-height:280px;overflow-y:auto;display:flex;flex-direction:column;gap:6px">
        ${d.auditoria.length ? d.auditoria.map(l => `
          <div style="font-size:12.5px;color:var(--txt-sec);border-left:2px solid var(--border);padding:4px 0 4px 10px">
            <strong style="color:var(--txt)">${esc(l.ator_nome || 'sistema')}</strong>
            ${esc(NOMES_ACAO[l.acao] || l.acao)}${l.detalhe ? ' — ' + esc(l.detalhe) : ''}
            <span style="color:var(--txt-muted)"> · ${fDataH(l.criado_em)}</span>
          </div>`).join('') : '<p style="font-size:13px;color:var(--txt-sec)">Nada registrado ainda.</p>'}
      </div>`;
  } catch (e) {
    box.innerHTML = `<div class="alerta erro">${esc(e.message)}</div>`;
  }
}

// ══════════════════════════════════════════════════════════
//  VALIDAÇÃO NO NAVEGADOR
// ══════════════════════════════════════════════════════════
// Espelha as regras do servidor só para dar retorno imediato enquanto a pessoa
// digita. Quem decide continua sendo o backend — isto aqui é conveniência.
const VALIDADORES = {
  cpf: { teste: cpfValido, erro: 'CPF inválido — confira os dígitos.' },
  cnh: { teste: cnhValida, erro: 'Número de CNH inválido.' },
  email: { teste: v => /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v) && !v.includes('..'), erro: 'E-mail inválido.' },
  telefone: { teste: telefoneValido, erro: 'Telefone inválido — confira o DDD.' },
  cep: { teste: v => /^\d{8}$/.test(v.replace(/\D/g, '')), erro: 'CEP precisa ter 8 dígitos.' },
  nome: { teste: v => /^[\p{L}\p{M}'’.\- ]{2,120}$/u.test(v.trim()), erro: 'Use apenas letras, espaços e hífen.' },
};

function cpfValido(valor) {
  const d = String(valor).replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (let r = 0; r < 2; r++) {
    const tam = 9 + r;
    let soma = 0;
    for (let i = 0; i < tam; i++) soma += Number(d[i]) * (tam + 1 - i);
    const resto = (soma * 10) % 11;
    if ((resto === 10 ? 0 : resto) !== Number(d[tam])) return false;
  }
  return true;
}

function cnhValida(valor) {
  const d = String(valor).replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  let s1 = 0, s2 = 0;
  for (let i = 0; i < 9; i++) { const n = Number(d[i]); s1 += n * (9 - i); s2 += n * (i + 1); }
  const r1 = s1 % 11, estourou = r1 > 9, dv1 = estourou ? 0 : r1;
  let r2 = s2 % 11;
  if (estourou) r2 = (r2 - 2 < 0) ? r2 + 9 : r2 - 2;
  const dv2 = r2 > 9 ? 0 : r2;
  return `${dv1}${dv2}` === d.slice(9);
}

const DDDS_VALIDOS = new Set([11,12,13,14,15,16,17,18,19,21,22,24,27,28,31,32,33,34,35,37,38,41,42,43,44,45,46,47,48,49,51,53,54,55,61,62,63,64,65,66,67,68,69,71,73,74,75,77,79,81,82,83,84,85,86,87,88,89,91,92,93,94,95,96,97,98,99]);
function telefoneValido(valor) {
  const d = String(valor).replace(/\D/g, '');
  if (d.length !== 10 && d.length !== 11) return false;
  if (!DDDS_VALIDOS.has(Number(d.slice(0, 2)))) return false;
  if (d.length === 11 && d[2] !== '9') return false;
  if (d.length === 10 && !'2345'.includes(d[2])) return false;
  return !/^(\d)\1+$/.test(d.length === 11 ? d.slice(3) : d.slice(2));
}

function limparDica(idCampo) {
  const d = document.getElementById('dica-' + idCampo);
  if (d) { d.textContent = ''; d.className = 'dica'; }
  const el = document.getElementById(idCampo);
  if (el) el.classList.remove('invalido', 'valido');
}

// Mostra o aviso embaixo do campo, sem bloquear a digitação.
function validarCampo(el, tipo) {
  const dica = document.getElementById('dica-' + el.id);
  const regra = VALIDADORES[tipo];
  if (!dica || !regra) return true;

  const valor = el.value.trim();
  if (!valor) { dica.textContent = ''; el.classList.remove('invalido', 'valido'); return true; }

  const ok = regra.teste(valor);
  dica.textContent = ok ? '' : regra.erro;
  dica.className = 'dica ' + (ok ? 'ok' : 'erro');
  el.classList.toggle('invalido', !ok);
  el.classList.toggle('valido', ok);
  return ok;
}

// ── CEP no cadastro de motorista ──────────────────────────
async function autofillCepMotorista() {
  const campo = document.getElementById('mm-cep');
  const dica  = document.getElementById('dica-mm-cep');
  const cep   = (campo.value || '').replace(/\D/g, '');
  if (cep.length !== 8) return;

  dica.textContent = 'Buscando endereço…';
  dica.className = 'dica';
  const data = await buscarCep(cep);
  if (!data) {
    dica.textContent = 'CEP não encontrado.';
    dica.className = 'dica erro';
    return;
  }
  dica.textContent = '';
  if (data.endereco) document.getElementById('mm-endereco').value = data.endereco;
  const cidade = document.getElementById('mm-cidade');
  if (!cidade.value && data.cidade) cidade.value = `${data.cidade} - ${data.uf}`;
}

// ══════════════════════════════════════════════════════════
//  TUTORIAL DE PRIMEIRO ACESSO
// ══════════════════════════════════════════════════════════
// Abre sozinho no primeiro login de cada pessoa e fica disponível no menu em
// "Como usar o sistema". O conteúdo muda conforme o perfil: não adianta explicar
// Financeiro para quem não tem acesso, nem falar de aprovação para o motorista.

const TUTORIAL = {
  // ── Passos comuns de quem trabalha na empresa ───────────
  boasVindas: {
    icone: 'hand',
    titulo: 'Bem-vindo ao TransLog',
    texto: `Este é o sistema de gestão de motoristas agregados da <strong>imediato nexway</strong>.
            Em poucos minutos você vai saber onde fica cada coisa.
            São <strong>{TOTAL} telas rápidas</strong> — dá para pular e rever depois pelo menu.`,
    dica: 'Pode voltar a este tutorial quando quiser, em "Como usar o sistema", no fim do menu lateral.',
  },
  dashboard: {
    icone: 'layout-dashboard',
    titulo: 'Dashboard: o resumo do dia',
    texto: `Os quatro cartões do topo mostram quantos motoristas estão <strong>ativos no Last</strong>,
            no <strong>First</strong>, quantos aguardam aprovação e quantos estão inativos.
            Clique em qualquer cartão para ir direto à lista já filtrada.<br><br>
            Logo abaixo ficam os motoristas ativos separados por operação, cada um com as
            pendências dele.`,
    dica: 'As etiquetas coloridas apontam o que precisa de ação: treinamento incompleto, pagamento aguardando aprovação e ocorrência aberta.',
  },
  motoristas: {
    icone: 'users',
    titulo: 'Motoristas: o cadastro',
    texto: `O jeito rápido é <strong>Convidar motorista</strong>: gere o link, mande no WhatsApp e o
            próprio motorista preenche a ficha dele — CPF, telefone, CNH e a senha que vai usar.
            O link vale 7 dias e serve para um cadastro só.<br><br>
            Se preferir cadastrar você mesmo, o botão <strong>Cadastro manual</strong> abre a ficha
            completa. Nos dois caminhos o sistema confere <strong>CPF, CNH, telefone e e-mail</strong>,
            e o <strong>CEP preenche o endereço sozinho</strong>.`,
    dica: 'Quem se cadastra pelo link entra como PENDENTE. Aprovar continua sendo decisão de vocês — o link cadastra, não aprova. No First, lembre de definir o HUB: é ele que decide de qual tabela de frete sai o pagamento.',
  },
  rotas: {
    icone: 'map',
    titulo: 'Rotas e Veículos',
    texto: `Em <strong>Veículos</strong> ficam os caminhões vinculados a cada motorista, com placa,
            modelo e tipo de carroceria.<br><br>
            Em <strong>Rotas</strong> você programa as viagens, acompanha o que está em trânsito e
            marca o que já foi entregue.`,
  },
  prospeccao: {
    icone: 'target',
    titulo: 'Prospecção',
    texto: `Área nova, reservada para a <strong>captação de novos agregados</strong>. Ela vai
            receber o cadastro de leads, o funil de captação e a integração com o
            <strong>BI da empresa</strong>.<br><br>
            Por enquanto ela mostra quais indicadores estão previstos e onde o painel vai aparecer.`,
    dica: 'Os números aparecem em branco de propósito: nada de dado inventado até a integração estar ligada.',
  },
  financeiro: {
    icone: 'wallet',
    titulo: 'Financeiro e Fechamentos',
    texto: `É aqui que o faturamento nasce. O caminho é:<br><br>
            <strong>1. Novo faturamento</strong> — escolha o motorista e o período (a quinzena sai sozinha).<br>
            <strong>2. Importe a planilha</strong> da operação com as rotas: rota, data, KM, paradas,
            frete, pedágio, dom/feriado. Aceita .csv e .xlsx.<br>
            <strong>3. Envie ao motorista</strong> — ele recebe o aviso e confere.<br>
            <strong>4. Se ele contestar</strong>, os ajustes chegam aqui para você aceitar ou recusar,
            um por um. Aceitar corrige o valor da rota na hora.<br>
            <strong>5. Aprove e marque como pago.</strong><br><br>
            As abas <strong>Last</strong> e <strong>First</strong> separam as duas operações, que se
            pagam por contas diferentes. Na mesma tela ficam os <strong>descontos</strong>.`,
    dica: 'A importação confere a planilha inteira antes de gravar: se uma linha estiver errada, nada entra e o sistema diz qual é. Depois de enviado ao motorista, as rotas não podem mais ser alteradas.',
  },
  operacoes: {
    icone: 'briefcase',
    titulo: 'Operações e Tabela de Valores',
    texto: `Em <strong>Operações</strong> você define horários, regras e local de cada CD, além do
            texto que os motoristas veem em Treinamentos, Política de Valores e Sobre a Empresa.<br><br>
            A <strong>Tabela de Valores</strong> guarda quanto se paga por região e perfil de veículo.`,
  },
  acompanhamento: {
    icone: 'graduation-cap',
    titulo: 'Treinamentos, Cartões e Feedbacks',
    texto: `<strong>Treinamentos</strong> mostra quanto de cada módulo o motorista já concluiu.<br>
            <strong>Cartões</strong> acompanha o envio e a ativação do cartão de pagamento.<br>
            <strong>Feedbacks</strong> reúne elogios, reclamações e ocorrências — e é por ali
            que você responde ao motorista.`,
    dica: 'A ocorrência aberta também aparece como etiqueta no card do motorista, para não passar batido.',
  },
  seguranca: {
    icone: 'shield-check',
    titulo: 'Sua conta e a segurança',
    texto: `Em <strong>Configurações</strong> você ativa a <strong>verificação em duas etapas</strong>:
            além da senha, o sistema passa a pedir um código de 6 dígitos do seu celular.<br><br>
            Marcando "não pedir de novo neste computador", o código só volta a ser solicitado
            se você trocar de aparelho ou de rede.`,
    dica: 'CPF e CNH aparecem mascarados para quem não é administrador. É proposital: cada perfil vê só o necessário.',
  },
  admin: {
    icone: 'user-cog',
    titulo: 'Administração (só para você)',
    texto: `Em Configurações você <strong>cadastra usuários</strong> definindo função e senha inicial,
            redefine senha, desativa contas e desliga a verificação em duas etapas de quem
            perdeu o celular.<br><br>
            O painel de <strong>Segurança do sistema</strong> registra quem viu ou alterou dado
            sensível — inclusive quem exportou a planilha de motoristas.`,
  },
  fim: {
    icone: 'check-circle-2',
    titulo: 'É isso. Bom trabalho!',
    texto: `Você já sabe onde fica cada coisa. Se ficar em dúvida, o botão
            <strong>"Como usar o sistema"</strong> no fim do menu traz este tutorial de volta.`,
  },

  // ── Passos do motorista ─────────────────────────────────
  motBoasVindas: {
    icone: 'hand',
    titulo: 'Bem-vindo ao TransLog',
    texto: `Este é o aplicativo da <strong>imediato nexway</strong> para você, motorista agregado.
            Aqui você acompanha suas rotas, seus pagamentos e seus treinamentos.<br><br>
            São <strong>{TOTAL} telas rápidas</strong> para você conhecer tudo.`,
  },
  motAtalhos: {
    icone: 'layout-dashboard',
    titulo: 'Sua tela inicial',
    texto: `A tela inicial tem atalhos para o que você mais usa: valores das rotas, suas rotas,
            faturamento, ocorrências, sua operação e seus dados.<br><br>
            O botão <strong>verde no canto</strong> abre os atalhos rápidos de qualquer tela.<br><br>
            O <strong>sininho 🔔</strong> no topo avisa o que aconteceu com as suas solicitações:
            quando entram em análise, quando são aprovadas ou reprovadas — e, se reprovadas, o motivo.`,
  },
  motPagamento: {
    icone: 'banknote',
    titulo: 'Meu Faturamento',
    texto: `Quem monta o fechamento é o <strong>financeiro</strong>. Quando ficar pronto, ele chega
            em <strong>Meu Faturamento</strong> e o sininho 🔔 avisa você.<br><br>
            Abra e <strong>confira rota por rota</strong>: data, KM, paradas, frete, pedágio e
            dom/feriado. Se estiver tudo certo, toque em <strong>"Está tudo certo"</strong>.<br><br>
            Se algo estiver diferente, use <strong>"Tenho uma divergência"</strong>: para cada rota
            você informa o valor que acha correto e o motivo. O financeiro analisa cada ponto e
            responde — aceitando ou explicando por que não.<br><br>
            Na mesma tela ficam os <strong>descontos</strong> e os <strong>espelhos de pagamento</strong>.`,
    dica: 'Todo valor que você ajustar precisa de um motivo escrito — é o que o financeiro lê para decidir. Não concordou com um desconto? O botão "Não concordo" abre a contestação.',
  },
  motOperacao: {
    icone: 'route',
    titulo: 'Minha Operação e Cartões',
    texto: `<strong>Minha Operação</strong> mostra o horário, o local e as regras do seu CD, além do
            valor da sua diária.<br><br>
            Em <strong>Cartões</strong> você acompanha o envio do cartão de pagamento e confirma o
            recebimento com uma foto.`,
  },
  motTreinamento: {
    icone: 'graduation-cap',
    titulo: 'Treinamentos, Ocorrências e Feedbacks',
    texto: `Os <strong>Treinamentos</strong> são obrigatórios: cinco módulos sobre início de operação,
            EPIs, pátio seguro, PNR e extravios. A empresa acompanha seu progresso.<br><br>
            <strong>Ocorrências</strong> é para problema que aconteceu <strong>na rota</strong> —
            atraso, avaria, acidente, problema com a carga ou com o veículo. Dá para anexar foto.<br><br>
            <strong>Feedbacks</strong> é para o que você acha do serviço: elogio, reclamação ou sugestão.`,
    dica: 'Em Dúvidas você encontra as respostas sobre datas de pagamento, adiantamento e documentação — inclusive por que rotas SPOT e SDD caem em dias diferentes.',
  },
  motSeguranca: {
    icone: 'shield-check',
    titulo: 'Sua conta',
    texto: `Em <strong>Configurações</strong> você mantém CNH, veículo e endereço atualizados, troca
            a senha e ativa a <strong>verificação em duas etapas</strong> — uma proteção a mais para
            os seus dados de pagamento.`,
    dica: 'Esqueceu a senha? Na tela de login dá para redefinir com CPF + telefone cadastrados.',
  },
};

// Monta a sequência conforme o perfil e as permissões da pessoa.
function passosDoTutorial() {
  const u = S.user || {};
  const p = u.permissoes || {};
  const T = TUTORIAL;

  if (u.perfil === 'motorista') {
    return [T.motBoasVindas, T.motAtalhos, T.motPagamento, T.motOperacao, T.motTreinamento, T.motSeguranca];
  }

  const passos = [T.boasVindas, T.dashboard];
  if (p.motoristas !== false) passos.push(T.motoristas);
  if (p.rotas !== false)      passos.push(T.rotas);
  if (p.prospeccao !== false) passos.push(T.prospeccao);
  if (p.financeiro !== false) passos.push(T.financeiro);
  if (p.operacoes !== false)  passos.push(T.operacoes);
  passos.push(T.acompanhamento, T.seguranca);
  if (u.perfil === 'admin')   passos.push(T.admin);
  passos.push(T.fim);
  return passos;
}

let tutPassos = [];
let tutIndice = 0;

function abrirTutorial(manual) {
  tutPassos = passosDoTutorial();
  tutIndice = 0;
  document.getElementById('tutorial-overlay').classList.add('aberto');
  document.body.style.overflow = 'hidden';
  renderTutorial();
  // Aberto pelo menu não deve reabrir sozinho depois; aberto sozinho no primeiro
  // acesso só é marcado como visto quando a pessoa chega ao fim ou pula.
  if (manual) S.tutorialManual = true;
}

function renderTutorial() {
  const passo = tutPassos[tutIndice];
  if (!passo) return tutorialFechar();

  const total = tutPassos.length;
  document.getElementById('tut-etapa').textContent = `Passo ${tutIndice + 1} de ${total}`;
  document.getElementById('tut-ic').innerHTML = `<i data-lucide="${esc(passo.icone)}"></i>`;
  document.getElementById('tut-titulo').textContent = passo.titulo;
  document.getElementById('tut-texto').innerHTML = passo.texto.replace('{TOTAL}', total);

  const dica = document.getElementById('tut-dica');
  if (passo.dica) { dica.innerHTML = '💡 ' + passo.dica; dica.style.display = ''; }
  else dica.style.display = 'none';

  document.getElementById('tut-pontos').innerHTML = tutPassos
    .map((_, i) => `<span class="tut-ponto ${i === tutIndice ? 'ativo' : (i < tutIndice ? 'visto' : '')}"></span>`)
    .join('');

  document.getElementById('tut-voltar').style.visibility = tutIndice === 0 ? 'hidden' : '';
  document.getElementById('tut-avancar').textContent = tutIndice === total - 1 ? 'Começar a usar' : 'Continuar ›';

  if (window.lucide?.createIcons) lucide.createIcons();
}

function tutorialAvancar() {
  if (tutIndice < tutPassos.length - 1) { tutIndice++; renderTutorial(); }
  else tutorialFechar();
}
function tutorialVoltar() {
  if (tutIndice > 0) { tutIndice--; renderTutorial(); }
}

function tutorialFechar() {
  document.getElementById('tutorial-overlay').classList.remove('aberto');
  document.body.style.overflow = '';
  // Marca como visto no servidor: a pessoa troca de computador e o sistema
  // continua sabendo que ela já passou por aqui.
  if (S.user && S.user.tutorial_visto === false) {
    S.user.tutorial_visto = true;
    API.setUser(S.user);
    API.tutorialVisto().catch(() => {});
  }
  S.tutorialManual = false;
}

document.addEventListener('keydown', e => {
  if (!document.getElementById('tutorial-overlay')?.classList.contains('aberto')) return;
  if (e.key === 'Escape')     tutorialFechar();
  if (e.key === 'ArrowRight') tutorialAvancar();
  if (e.key === 'ArrowLeft')  tutorialVoltar();
});

// ══════════════════════════════════════════════════════════
//  COMPUTADORES LEMBRADOS (dispositivos confiáveis)
// ══════════════════════════════════════════════════════════
async function carregarDispositivos() {
  const caixas = ['lista-dispositivos', 'lista-dispositivos-mot']
    .map(id => document.getElementById(id)).filter(Boolean);
  if (!caixas.length) return;
  const pintar = h => caixas.forEach(c => { c.innerHTML = h; });
  try {
    const lista = await API.dispositivos();
    if (!lista.length) {
      pintar(`<p style="font-size:13px;color:var(--txt-sec);line-height:1.6">
        Nenhum aparelho lembrado. Com a verificação em duas etapas ligada, marque
        "não pedir o código de novo neste computador" ao entrar para deixar de digitar
        o código toda vez neste aparelho.</p>`);
      return;
    }
    pintar(`
      <div class="cards">${lista.map(d => `
        <div class="card">
          <div class="card-h">
            <div>
              <div class="card-nome">💻 ${esc(d.apelido || 'Aparelho')}</div>
              <div class="card-sub">IP ${esc(d.ip)} · último acesso ${fDataH(d.ultimo_uso)}</div>
            </div>
            <button class="btn ghost sm" onclick="esquecerDispositivo('${d.id}')">Esquecer</button>
          </div>
          <div class="card-meta"><span class="tag">Válido até ${fData(d.expira_em)}</span></div>
        </div>`).join('')}
      </div>
      <button class="btn ghost sm" style="margin-top:10px" onclick="esquecerDispositivo('todos')">
        🚫 Esquecer todos os aparelhos
      </button>`);
  } catch (e) {
    pintar(`<div class="alerta erro">${esc(e.message)}</div>`);
  }
}

function esquecerDispositivo(id) {
  const todos = id === 'todos';
  confirmarAcao({
    titulo: todos ? 'Esquecer todos os aparelhos?' : 'Esquecer este aparelho?',
    texto: todos
      ? 'Todos os computadores vão pedir o código de verificação no próximo acesso. Use isto se perdeu um aparelho ou desconfia de algum acesso.'
      : 'Este computador vai pedir o código de verificação no próximo acesso.',
    icone: '💻', textoOk: 'Esquecer', perigo: true,
    aoConfirmar: async () => {
      try {
        const r = await API.esquecerDispositivo(id);
        // Se apagou tudo, o token guardado aqui também perdeu a validade.
        if (todos) API.remDispositivo();
        toast('ok', r.mensagem);
        carregarDispositivos();
      } catch (e) { toast('erro', e.message); }
    }
  });
}

// ══════════════════════════════════════════════════════════
//  COMPROVANTES ENVIADOS PELO MOTORISTA
// ══════════════════════════════════════════════════════════
// Antes, a foto do treinamento do app Logistic e a do cartão ficavam guardadas
// no banco e ninguém do escritório via — o motorista enviava e o comprovante
// morria ali. Agora as duas aparecem no card, com o mesmo fluxo de aprovação.

const ROTULO_COMPROVANTE = {
  nao_enviado: { txt: '⏳ Aguardando envio',   cls: 'lar'  },
  em_analise:  { txt: '🔎 Aguardando validação', cls: 'lar'  },
  aprovado:    { txt: '✅ Aprovado',            cls: 'lima' },
  reprovado:   { txt: '❌ Reprovado',           cls: 'verm' },
};

function blocoComprovante({ titulo, foto, enviadoEm, status, obs, acao, id, nome }) {
  const st = ROTULO_COMPROVANTE[status] || ROTULO_COMPROVANTE.nao_enviado;
  const url = urlSegura(foto);

  if (!url) {
    return `<div class="comprov">
      <div class="comprov-txt">
        <div class="comprov-titulo">${esc(titulo)}</div>
        <div class="comprov-sub">Nada enviado ainda.</div>
      </div>
      <span class="tag lar">⏳ Aguardando envio</span>
    </div>`;
  }

  const podeAvaliar = status !== 'aprovado';
  return `<div class="comprov ${status === 'reprovado' ? 'reprovado' : (status === 'aprovado' ? 'aprovado' : '')}">
    <img class="comprov-foto" src="${url}" alt="Comprovante enviado"
         onclick="event.stopPropagation();abrirLightbox('${jsStr(url)}')" title="Clique para ampliar">
    <div class="comprov-txt">
      <div class="comprov-titulo">${esc(titulo)}</div>
      <div class="comprov-sub">Enviado em ${enviadoEm ? fDataH(enviadoEm) : '—'}</div>
      ${obs ? `<div class="comprov-obs">💬 ${esc(obs)}</div>` : ''}
    </div>
    <div class="comprov-acoes">
      <span class="tag ${st.cls}">${st.txt}</span>
      ${podeAvaliar ? `
        <button class="btn sm" style="background:var(--verde-fundo);color:#fff"
                onclick="event.stopPropagation();${acao}('${id}','aprovado','${jsStr(nome)}')">✅ Aprovar</button>
        <button class="btn ghost sm"
                onclick="event.stopPropagation();${acao}('${id}','reprovado','${jsStr(nome)}')">❌ Reprovar</button>` : ''}
    </div>
  </div>`;
}

function avaliarTreinoLogistic(id, status, nome) {
  avaliarComprovante(id, status, nome, API.avaliarTreinoLogistic, carregarTreinamentosAdmin,
    'comprovante do treinamento');
}
function avaliarFotoCartao(id, status, nome) {
  avaliarComprovante(id, status, nome, API.avaliarFotoCartao, carregarCartoesAdmin,
    'foto do cartão');
}

// Aprovar é um clique. Reprovar pede o motivo — é ele que aparece na tela do
// motorista, senão a pessoa fica sem saber o que corrigir.
function avaliarComprovante(id, status, nome, chamada, recarregar, oQue) {
  if (status === 'aprovado') {
    return confirmarAcao({
      titulo: `Aprovar o ${oQue}?`,
      texto: `${nome} vai ver o comprovante como aprovado.`,
      icone: '✅', textoOk: 'Aprovar',
      aoConfirmar: async () => {
        try {
          const r = await chamada(id, 'aprovado');
          toast('ok', r.mensagem);
          recarregar();
        } catch (e) { toast('erro', e.message); }
      },
    });
  }

  abrirMotivoReprovacao({ nome, oQue, aoConfirmar: async motivo => {
    try {
      const r = await chamada(id, 'reprovado', motivo);
      toast('ok', r.mensagem);
      recarregar();
    } catch (e) { toast('erro', e.message); }
  }});
}

let reprovacaoPendente = null;
function abrirMotivoReprovacao({ nome, oQue, aoConfirmar }) {
  reprovacaoPendente = aoConfirmar;
  document.getElementById('rep-titulo').textContent = `Reprovar o ${oQue}`;
  document.getElementById('rep-sub').textContent =
    `${nome} vai ver esta mensagem e poderá enviar de novo.`;
  v('rep-motivo').value = '';
  document.getElementById('rep-erro').style.display = 'none';
  abrirModal('m-reprovar');
  setTimeout(() => v('rep-motivo').focus(), 120);
}
async function confirmarReprovacao() {
  const motivo = v('rep-motivo').value.trim();
  const erroEl = document.getElementById('rep-erro');
  if (motivo.length < 5) {
    erroEl.textContent = 'Escreva o motivo — o motorista precisa saber o que corrigir.';
    erroEl.style.display = '';
    return;
  }
  fechar('m-reprovar');
  if (reprovacaoPendente) await reprovacaoPendente(motivo);
  reprovacaoPendente = null;
}
