// site/js/stats.js - the aggregate visit counter. GoatCounter's count.js is vendored under
// site/vendor/goatcounter/ and served from this site, so no CDN is involved; the beacon it
// sends is the only request that leaves the browser.
//
// Nothing here may ever carry an answer, a typed word or anything that identifies a person.
// That is why stat() only accepts a known kind and ids that are already ASCII slugs: a
// Serbian sentence, a search query or a pupil's response cannot get through eventName().

// The one line that changes when the counter moves to a server of our own.
const ENDPOINT = "https://znanjograf.goatcounter.com/count";

// kind -> the most ids it takes. An event outside this list is never sent.
const KINDS = {
  "topic-open": 1,
  "question-show": 1,
  "question-submit": 1,
  "diagnose-start": 2,
  "diagnose-done": 1,
  "script-switch": 1,
};

// A topic id, a question id, a grade or "lat"/"cyr" - and nothing else.
const SAFE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Hosts that are somebody's own machine, the same set count.js filters on.
const PRIVATE_HOST = /^(?:localhost|127\.[\d.]+|10\.[\d.]+|192\.168\.[\d.]+|0\.0\.0\.0|172\.(?:1[6-9]|2\d|3[01])\.[\d.]+)$/;

const QUEUE_LIMIT = 50;

// Kinds that count where the reader is rather than something they did. An arrow key at the
// edge of the plate keeps the topic that is open, and the map draws the open panel again when
// the fragment changes around it; neither is a second visit.
const ONCE_IN_A_ROW = new Set(["topic-open"]);

// A build served from a private host is never counted. Set this key to "t" in the browser
// console to watch the counter work before a release; it survives the move between the two
// script trees, which a fragment does not.
const FORCE_KEY = "zg.stats.force";

let active = false;
let loaded = false;
let lastPlace = null;
const queue = [];

/**
 * Whether this browser may be counted at all. Do Not Track and Global Privacy Control are
 * honoured here because GoatCounter deliberately ignores both; when this says no, count.js is
 * never even downloaded. `store` is localStorage, or null where the browser denies it.
 *
 * `force` lifts the private-host rule only, so the counter can be watched on a local build.
 * It never lifts Do Not Track or Global Privacy Control.
 */
export function shouldTrack(nav, loc, store, force = false) {
  if (!nav || !loc) return false;
  if (nav.doNotTrack === "1" || nav.doNotTrack === "yes") return false;
  if (nav.globalPrivacyControl === true) return false;
  if (loc.protocol !== "https:" && loc.protocol !== "http:") return false;
  if (!force && PRIVATE_HOST.test(String(loc.hostname || ""))) return false;
  try {
    if (store && store.getItem("skipgc") === "t") return false;
  } catch {
    return false;
  }
  return true;
}

/**
 * The path of one event, or null when it is not one we send. Each id has to be an ASCII slug,
 * so free text and Cyrillic are rejected here rather than filtered out later.
 */
export function eventName(kind, ids = []) {
  if (!Object.hasOwn(KINDS, kind)) return null;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > KINDS[kind]) return null;
  for (const id of ids) {
    if (typeof id !== "string" || !SAFE_ID.test(id)) return null;
  }
  return [kind, ...ids].join("/");
}

/** Whether an event only repeats the place counted just before it, so it is not sent again. */
export function repeats(kind, name, previous) {
  return ONCE_IN_A_ROW.has(kind) && name === previous;
}

function send(path) {
  try {
    window.goatcounter.count({ event: true, path });
  } catch {
    // A counter is never worth breaking a page for.
  }
}

/** Whether the reader of a local build asked for the counter anyway. */
function forced(store) {
  try {
    return !!store && store.getItem(FORCE_KEY) === "t";
  } catch {
    return false;
  }
}

/** Loads the vendored counter and counts this page. Called once, from initCommon. */
export function initStats() {
  if (active || typeof window === "undefined" || typeof document === "undefined" || !document.head) return;
  const loc = window.location;
  if (!loc) return;
  let store = null;
  try {
    store = window.localStorage;
  } catch {
    store = null;
  }
  const force = forced(store);
  if (!shouldTrack(typeof navigator === "undefined" ? null : navigator, loc, store, force)) return;
  active = true;

  const script = document.createElement("script");
  script.src = new URL("../vendor/goatcounter/count.js", import.meta.url).href;
  script.async = true;
  script.dataset.goatcounter = ENDPOINT;
  // no_onload leaves the pageview to us, so the checks above are the only gate that runs.
  // allow_local has to be asked for as well: count.js repeats the private-host check of its own.
  script.dataset.goatcounterSettings = JSON.stringify(force ? { no_onload: true, allow_local: true } : { no_onload: true });
  script.addEventListener("load", () => {
    loaded = true;
    try {
      window.goatcounter.count();
    } catch {
      loaded = false;
      active = false;
      return;
    }
    while (queue.length > 0) send(queue.shift());
  });
  script.addEventListener("error", () => {
    active = false;
    queue.length = 0;
  });
  document.head.append(script);
}

/** Sends one event, or holds it until the counter has loaded. Silently does nothing when off. */
export function stat(kind, ...ids) {
  const name = eventName(kind, ids);
  if (name === null || !active) return;
  if (ONCE_IN_A_ROW.has(kind)) {
    if (repeats(kind, name, lastPlace)) return;
    lastPlace = name;
  }
  if (loaded) send(name);
  else if (queue.length < QUEUE_LIMIT) queue.push(name);
}
