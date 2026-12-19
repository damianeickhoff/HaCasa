// Room for tools of your own while working on the panel. This file does nothing. In a dev build (npm run dev, watch,
// deploy:dev) a dev/private/lab/lab.js on your computer takes its place (build.mjs); that folder is git-ignored, so it is
// never in the repository, and a release build doesn't look for it.
export const labPages = {}, labUrls = {}, labStyles = "";   // own pages: PAGES and PAGE_URL entries (pages.js), and their CSS
export const labPage = () => null;                  // (panel, key) → the page
export const labHass = hass => hass;                // (hass, panel) → the hass the panel works with
export const labUpdate = () => {};                  // (panel): the start of every update
export const labConfig = () => {};                  // (panel): after the settings changed
export const labRooms = rooms => rooms;             // (rooms, every area, hass) → the rooms in the navigation
export const labHome = rooms => rooms;              // (rooms, hass) → the rooms the home page adds up
export const labShowAll = () => false;              // (hass, room id): show every card of this room
export const labLayout = () => null;                // (panel) → a layout of your own instead of the panel's home and room pages
export const labLayoutDone = () => {};              // (panel): after a render with it
export const labLook = () => "";                    // ({ ld, lset, field, mark }) → its row in Settings → Appearance
export const labFill = (hass, key, cfg = {}) => cfg;   // (hass, key, settings) → the sensors of a panel card
