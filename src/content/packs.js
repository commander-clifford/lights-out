/**
 * Pack metadata is deliberately separate from the game board data.  The web
 * build can display the same catalog as the iPhone build, while the native
 * purchase adapter decides whether a paid pack is actually owned.
 */
export const PACK_CATALOG = [
  { id: 'first-light', title: 'First Light', detail: 'Included game pack', access: 'included' },
  { id: 'crosswire', title: 'Crosswire', detail: 'Complete First Light', access: 'progress' },
  { id: 'short-circuit', title: 'Short Circuit', detail: 'Complete Crosswire', access: 'progress' },
  { id: 'night-shift', title: 'Night Shift', detail: 'Complete Short Circuit', access: 'progress' },
  { id: 'blackout', title: 'Blackout', detail: 'Complete Night Shift', access: 'progress' },
  { id: 'pulse', title: 'Pulse', detail: 'Bonus pack', access: 'premium', productId: 'com.lightsout.pack.pulse', price: '$0.99' },
  { id: 'afterglow', title: 'Afterglow', detail: 'Bonus pack', access: 'premium', productId: 'com.lightsout.pack.afterglow', price: '$0.99' },
  { id: 'static', title: 'Static', detail: 'Bonus pack', access: 'premium', productId: 'com.lightsout.pack.static', price: '$0.99' },
  { id: 'switchback', title: 'Switchback', detail: 'Bonus pack', access: 'premium', productId: 'com.lightsout.pack.switchback', price: '$0.99' },
  { id: 'overload', title: 'Overload', detail: 'Bonus pack', access: 'premium', productId: 'com.lightsout.pack.overload', price: '$0.99' }
];

/**
 * This returns a display state only. A native StoreKit adapter will replace
 * the future `ownedProductIds` source, so the UI never has to fake a payment.
 */
export function packAvailability(pack, ownedProductIds = []) {
  if (pack.access === 'included') return { state: 'owned', callToAction: 'Play' };
  if (pack.access === 'progress') return { state: 'locked', callToAction: 'Locked' };
  return ownedProductIds.includes(pack.productId)
    ? { state: 'owned', callToAction: 'Play' }
    : { state: 'premium', callToAction: pack.price };
}
