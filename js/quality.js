// Quality tier, chosen once from the device and the connection.
// "lite" is for phones and tablets: less to build, draw and download.
const coarse = matchMedia('(pointer: coarse)').matches;
const small = Math.min(innerWidth, innerHeight) < 600;
const conn = navigator.connection || {};
const slowNet = !!conn.saveData || ['slow-2g', '2g', '3g'].includes(conn.effectiveType);
const forced = new URLSearchParams(location.search).get('q'); // ?q=lite or ?q=full for testing

export const lite = forced ? forced === 'lite' : (coarse || small);

export const Q = {
  lite,
  slowNet,
  pixelRatio: Math.min(devicePixelRatio, lite ? 1.25 : 1.5),
  antialias: !lite,
  shadows: !lite,
  terrainCell: lite ? 18 : 12,        // metres between terrain vertices
  terrainPad: lite ? 1100 : 1700,     // how far the land reaches from the river
  far: lite ? 4500 : 9000,
  cull: lite ? 0.7 : 1,               // multiplier on every distance-cull radius
  veg: lite ? 0.55 : 1,               // multiplier on scattered vegetation
  traffic: lite ? 24 : 46,
  fields: lite ? 40 : 70,
  // The banana scan is 1 MB of geometry for a few hanging bunches: skip it when
  // bandwidth or memory is scarce and keep the procedural stand-in.
  skipModels: lite || slowNet ? ['bananas'] : [],
};
