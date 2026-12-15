/** While the Add-section picker is open its previews show made-up data, never the seller's real products or collections:
 *  a preview is a demo of the design. Switched on by the picker for as long as it is open. */
let on = false;
export function setPreviewSample(value: boolean) { on = value; }
export const isPreviewSample = () => on;

export const sampleImage = (i: number) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="hsl(${30 + i * 18},22%,${82 - (i % 3) * 5}%)"/><circle cx="300" cy="250" r="95" fill="#ffffff66"/><rect x="170" y="380" width="260" height="22" rx="11" fill="#ffffff55"/></svg>`)}`;
