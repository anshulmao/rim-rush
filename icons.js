'use strict'
// One stroke vocabulary for tactics, ratings and player abilities.
const glyphs={
  star:'<path d="M12 2 15 8 22 9 17 14 18 21 12 18 6 21 7 14 2 9 9 8Z" fill="currentColor"/>',
  trophy:'<use href="#goblet"/>',
  pass:'<path d="M3 9H20L15 4M21 15H4L9 20"/>',
  rebound:'<path d="M2 18H22M5 18 7 22H17L19 18M12 12V3M7 8 12 3 17 8"/>',
  ball:'<circle cx="12" cy="12" r="10"/><path d="M4 6Q14 10 17 20M3 16Q15 14 18 4M10 3Q10 11 22 11M3 9Q12 14 10 22"/>',
  controls:'<rect x="1.5" y="5" width="21" height="14" rx="2"/><path d="M5 9h2m2 0h2m2 0h2m2 0h2M5 12h2m2 0h2m2 0h2m2 0h2M8 15h8"/>',
  flip:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M4 9c-5 4 1 7 8 7s13-3 8-7M6 13l-3 3 3 3"/>',
  auto:'<circle cx="12" cy="12" r="4"/><path d="M4 10A8 8 0 0 1 18 6L21 9m0-5v5h-5M20 14A8 8 0 0 1 6 18l-3-3m0 5v-5h5"/>',
  three:'<path d="M2 20V4h20v16M2 15c5-10 15-10 20 0M9 4v2h6V4M10 13h2a1.8 1.8 0 1 1 0 3.6h-1m1 0a1.8 1.8 0 0 1 0 3.6h-2"/>',
  cut:'<circle cx="5" cy="18" r="2.6"/><path d="M3 4h17M9 4v4h6V4M9 18q12-1 6-7m-.4 4V11h4"/>',
  handles:'<circle cx="17" cy="7" r="4.5"/><path d="M12.5 7h9M17 2.5c-2.5 3-2.5 6 0 9M2 7l6 12 5-8M4 21h16M3 12l-1-5 5 1"/>',
  screen:'<path d="M4 20c0-10 15-6 15-16M15 6l4-3 2 4M8 6v5M5.5 6h5m-5 5h5"/><circle cx="17" cy="17" r="3"/>',
  roll:'<circle cx="5" cy="19" r="2"/><path d="M3 5h5m-5 6h5M5.5 5v6M9 18Q22 16 17 4m-3 4 3-4 4 3"/>',
  pop:'<circle cx="5" cy="19" r="2"/><path d="M3 5h5m-5 6h5M5.5 5v6M9 18Q11 5 14 8L21 17m0-5v5h-5"/>',
  random:'<path d="M3 6h3c6 0 6 12 12 12h3l-3 3m3-3-3-3M3 18h3c2 0 3-1 4-3M14 9c1-2 2-3 4-3h3l-3-3m3 3-3 3"/>',
  back:'<path d="M12 2l8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5zM8 10l4 4 4-4"/>',
  half:'<path d="M3 3h18v18H3zM3 12h18M8 18l4-4 4 4"/><circle cx="12" cy="7.4" r="1.5"/>',
  full:'<path d="M4 20V4M20 20V4M8 10l4-5 4 5M8 18l4-5 4 5"/>',
  bolt:'<path d="M14 2L4 14h7l-1 8 10-13h-8z" fill="currentColor"/>',
  meteor:'<circle cx="9" cy="15" r="6"/><path d="M4 11l6-8m1 6 9-7-4 8 6-2-8 11M6 14q3 0 3 4"/>',
  dash:'<path d="M2 7h7M2 12h4M3 17h6M10 6l6 6-6 6m6-12 6 6-6 6"/>',
  sun:'<circle cx="12" cy="12" r="5"/><path d="M12 2v2m7-2-2 3m5 7h-2m0 7-3-2m-5 5v-2m-7 0 2-3m-5-5h2M5 4l2 2"/>',
  orbit:'<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="11.7" ry="3.4" transform="rotate(-35 12 12)"/>',
  frost:'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 2 3-2M9 20l3-2 3 2M3 10l3-1-1-4m14 14-1-4 3-1m-18 0 3 1-1 4M19 5l-1 4 3 1"/>',
  step:'<path d="M3 7h9a5 5 0 1 1 0 10H7m0-6L3 7l4-4M3 14v6"/>',
  wind:'<path d="M2 8h11a3 3 0 1 0-3-3M4 12h15a2.5 2.5 0 1 0-2-4M2 16h10a3 3 0 1 1-3 3"/>',
  gravity:'<path d="M2 4l6 5H3m5 0V4m14 0-6 5h5m-5 0V4M2 15l6 5m14-5-6 5"/><circle cx="12" cy="14" r="3"/>',
  dunk:'<path d="M2 11h20M4 11l3 10h10l3-10M9 11l3 10 3-10"/><circle cx="12" cy="6" r="4"/>',
  nova:'<path d="M12 1.5 14.4 9.6 22.5 12 14.4 14.4 12 22.5 9.6 14.4 1.5 12 9.6 9.6Z" fill="currentColor"/><path d="M4.5 4.5l2 2m11-2-2 2m-11 13 2-2m11 2-2-2"/>',
  steal:'<path d="M2 8h5m-3 5h5m-6 5h5"/><circle cx="16" cy="12" r="6"/><path d="M12 8l8 8m-8 0 8-8"/>'
}
glyphs.shield=glyphs.back
function icon(name){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+glyphs[name]+'</svg>'
}
