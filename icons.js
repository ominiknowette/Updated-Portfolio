const paths={
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  external:'<path d="M14 4h6v6m0-6-10 10"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  book:'<path d="M12 7c-3-2-6-2-9-1v13c3-1 6-1 9 1m0-13c3-2 6-2 9-1v13c-3-1-6-1-9 1V7Z"/>',
  back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3"/>',
  folderOpen:'<path d="M3 7V5a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v2M2 10h20l-2 9H4l-2-9Z"/>',
  folderClose:'<path d="M3 7V5a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v2M2 10h20l-2 9H4l-2-9Z"/><path d="m9 13 3 3 3-3"/>',
  responsive:'<rect x="2.5" y="4" width="14" height="10" rx="1.6"/><path d="M6.5 18h5M9.5 14v4"/><rect x="15.5" y="9.5" width="6" height="10" rx="1.2" fill="var(--paper)"/><path d="M18.2 17h.6"/>',
  ui:'<rect x="3" y="3.5" width="18" height="17" rx="2"/><path d="M3 9h18M9.5 9v11.5"/>',
  graphic:'<path d="M15.7 21.3l5.6-5.6L19 13.4l-5.6 5.6 2.3 2.3Z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5Z"/><path d="m2 2 7.6 7.6"/><circle cx="11" cy="11" r="2"/>',
  previous:'<path d="M19 12H5m6 6-6-6 6-6"/>',
  next:'<path d="M5 12h14m-6-6 6 6-6 6"/>'
};

export function icon(name){
  return `<svg class="ui-icon ui-icon-${name}" aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.arrow}</svg>`;
}
