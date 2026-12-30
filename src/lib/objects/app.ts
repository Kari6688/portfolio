/**
 * Days 14 and 15, My objects and the Wishlist, also run as an app of their
 * own on this address. The middleware serves them there and sends any other
 * path back to the main site; the pages drop their Back link there and when
 * the app is opened from a home screen.
 *
 * Change the address here and the middleware follows. The domain itself is
 * added to the project in Vercel.
 */
export const OBJECTS_APP_HOST = "things.karidesign.studio";

/** Request header the middleware sets on the app's own address. */
export const APP_HEADER = "x-objects-app";

/** Paths the app owns; anything else on its address goes to the main site. */
export const APP_PATHS = ["/objects", "/wishlist", "/api/objects"];
