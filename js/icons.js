const paths={
 again:'M3 4v6h6M3.6 9a9 9 0 1 1 1.2 8.4',
 compare:'M16 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M22 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 tag:'M3 3v8l10 10 8-8L11 3ZM8 8h.01',
 orbit:'M20 12a8 8 0 1 1-8-8m2.5 0a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M1 18Q9 17 22 8M8 22q14 0 15-10',
 sliders:'M3 6h10m4 0h4M3 12h3m4 0h11M3 18h10m4 0h4M17 6a2 2 0 1 0-4 0 2 2 0 1 0 4 0M10 12a2 2 0 1 0-4 0 2 2 0 1 0 4 0M17 18a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
 down:'M6 9l6 6 6-6',right:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',
 search:'M17 17l4.7 4.7 M18.5 10.5a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 layers:'M12 2L1.5 7.5 12 13l10.5-5.5L12 2zm-10 10 10 5.4L22 12M2 16.5 12 22l10-5.5',
 compass:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0 M16.6 7.4l-2.8 6.4-6.4 2.8 2.8-6.4z',
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0 M9.2 9a2.9 2.9 0 1 1 4.5 2.4q-1.7 1-1.7 2.6 M12 17h.01',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',shrink:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',close:'M5 5l14 14M19 5L5 19',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 1v5m0 12v5M1 12h5m12 0h5 M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 tilt:'M21.7 9.3c1 2.5-2.5 6-8.2 7.9S2.8 19 2 16.3s2.8-6.4 8.2-8.2 10.6-1.5 11.5 1.2 M12 3v18',
 solar:'M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0 M9 3a9.6 9.6 0 1 0 10.8 3.5 M17 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 pause:'M7 5h3v14H7zM14 5h3v14h-3z',play:'M6.5 4.5v15L19 12z',
 rewind:'M11.5 5.6v12.8L2 12z M21.8 5.6v12.8L12.4 12z',fast:'M12.5 5.6v12.8L22 12zM2.2 5.6v12.8L11.6 12z',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M7.5 2v5m9-5v5 M3 10h18m-13 4h.5m3.5 0h.5m3.5 0h.5M8 17.5h.5m3.5 0h.5',
 route:'M6.5 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M23 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7 16h8a2 2 0 1 0 0-4H9a2.5 2.5 0 0 1 0-5h8',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6m0-10v.2',
 spin:'M12 3v18M8 7C-1 9-1 15 8 17m8 0c9-2 9-8 0-10M4 18l4-1-1-4',
 check:'M4 12l5 5L20 6',book:'M12 6c-3-2-6-2-10-1v14q6-2 10 1 4-3 10-1V5q-6-1.5-10 1v14',
 image:'M3 3h18v18H3zM3 16l5-5 6 6 3-3 4 4M15 8h.05',cube:'M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5m-10 5v10'
}
export function icon(n){const solid=['pause','play','rewind','fast'].includes(n);return '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="'+(solid?1:1.7)+'" fill="'+(solid?'currentColor':'none')+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[n]+'"/></svg>'}
document.querySelectorAll('i[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))
