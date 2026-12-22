import { DAY, MINUTE, DEFAULT_DAYS, clampDays } from './shared.js';
import { kindOf } from './obituaries.js';

const ALARM = 'rounds';
const PERIOD_MIN = 5;
// If the rounds were interrupted (browser closed, computer asleep), wait this
// long before burying anyone, so nobody returns from holiday to a massacre.
const GRACE = 30 * MINUTE;
// How long after browser start restored tabs can reclaim their old records.
const ADOPTION_WINDOW = 10 * MINUTE;
const MAX_OBITS = 500;

// Tab events arrive in bursts. Every read-modify-write goes through this queue
// so that no two of them overwrite each other.
let tail = Promise.resolve();
function enqueue(job) {
  const run = tail.then(job);
  tail = run.catch((error) => console.error('The Daily Tabituary:', error));
  return run;
}

// ---------- tab records ----------
// tabs: { [tabId]: { url, openedAt, lastActive, active, windowId, session, fresh } }

// Tab ids do not survive a browser restart. storage.session does not either,
// which makes it a reliable marker for "this record is from a previous run".
async function currentSession() {
  const { session } = await chrome.storage.session.get('session');
  if (session) return session;
  const created = { id: crypto.randomUUID(), startedAt: Date.now() };
  await chrome.storage.session.set({ session: created });
  return created;
}

const urlOf = (tab) => tab.url || tab.pendingUrl || '';

async function updateRecords(change) {
  const session = await currentSession();
  const { tabs: records = {} } = await chrome.storage.local.get('tabs');
  const result = await change(records, session);
  await chrome.storage.local.set({ tabs: records });
  return result;
}

function track(records, session, tab) {
  let record = records[tab.id];
  if (record?.session !== session.id) {
    const orphan = record;
    record = {
      url: urlOf(tab), openedAt: Date.now(), lastActive: Date.now(),
      active: tab.active, windowId: tab.windowId, session: session.id, fresh: true,
    };
    // Same id and same address: the extension was reloaded, not the browser.
    if (orphan && orphan.url === record.url) inherit(record, orphan);
    else if (orphan) records[`lost-${crypto.randomUUID()}`] = orphan;
    records[tab.id] = record;
  }
  if (record.fresh && !tab.openerTabId) adopt(records, session, record, urlOf(tab));
  return record;
}

function inherit(record, orphan) {
  record.openedAt = orphan.openedAt;
  record.lastActive = orphan.lastActive;
  record.fresh = false;
}

// Give a restored tab the history it had before the browser was closed.
function adopt(records, session, record, url) {
  if (!url || Date.now() - session.startedAt > ADOPTION_WINDOW) return;
  const key = Object.keys(records).find(
    (k) => records[k].session !== session.id && records[k].url === url);
  if (!key) return;
  inherit(record, records[key]);
  delete records[key];
}

function touchActive(records, tab) {
  const now = Date.now();
  for (const [id, record] of Object.entries(records)) {
    if (record.windowId !== tab.windowId || !record.active || id === String(tab.id)) continue;
    record.active = false;
    record.lastActive = now; // it was on screen until this moment
  }
  const record = records[tab.id];
  Object.assign(record, { active: true, windowId: tab.windowId, lastActive: now });
}

const syncAll = () => enqueue(() => updateRecords(async (records, session) => {
  for (const tab of await chrome.tabs.query({})) track(records, session, tab);
}));

// ---------- rounds ----------

const isProtected = (tab) => tab.active || tab.pinned || tab.audible;
// Only web pages can be reliably reopened, so only web pages are buried.
const isWebPage = (tab) => /^https?:/.test(tab.url || '');

async function makeRounds() {
  const now = Date.now();
  const { days, lastCheck, graceUntil = 0 } =
    await chrome.storage.local.get(['days', 'lastCheck', 'graceUntil']);
  const interrupted = !lastCheck || now - lastCheck > 3 * PERIOD_MIN * MINUTE;
  const quietUntil = interrupted ? now + GRACE : graceUntil;
  await chrome.storage.local.set({ lastCheck: now, graceUntil: quietUntil });

  const limit = clampDays(days ?? DEFAULT_DAYS) * DAY;
  const doomed = await updateRecords(async (records, session) => {
    const tabs = await chrome.tabs.query({});
    const open = new Set(tabs.map((tab) => String(tab.id)));
    const adopting = now - session.startedAt <= ADOPTION_WINDOW;
    for (const tab of tabs) {
      const record = track(records, session, tab);
      record.active = tab.active;
      record.windowId = tab.windowId;
      if (isProtected(tab)) record.lastActive = now;
    }
    for (const [id, record] of Object.entries(records)) {
      const previousRun = record.session !== session.id;
      if (previousRun ? !adopting : !open.has(id)) delete records[id];
    }
    if (now < quietUntil) return [];
    return tabs
      .filter((tab) => isWebPage(tab) && !isProtected(tab))
      .filter((tab) => now - records[tab.id].lastActive >= limit)
      .map((tab) => ({ id: tab.id, ...records[tab.id] }));
  });

  for (const record of doomed) {
    try {
      await bury(record);
    } catch (error) {
      console.error('The Daily Tabituary: burial postponed.', error);
    }
  }
}

const findTab = (id) => chrome.tabs.get(id).catch(() => null);

async function bury({ id, openedAt, lastActive }) {
  const favicon = await readFavicon((await findTab(id))?.url);
  // Look again right before closing: the user may have just come back to it.
  const tab = await findTab(id);
  if (!tab || isProtected(tab) || !isWebPage(tab)) return;

  const { obits = [], counts = {} } = await chrome.storage.local.get(['obits', 'counts']);
  const kind = kindOf(tab.url);
  const obit = {
    id: crypto.randomUUID(),
    title: tab.title || tab.url,
    url: tab.url,
    favicon, kind, openedAt, lastActive,
    closedAt: Date.now(),
    survivors: (await chrome.tabs.query({})).length - 1,
    n: counts[kind] ?? 0,   // how many of this kind came before; rotates the jokes
    seq: counts.all ?? 0,
  };
  counts[kind] = obit.n + 1;
  counts.all = obit.seq + 1;

  // Saved before closing. If storage fails this throws and the tab lives.
  await chrome.storage.local.set({ obits: [obit, ...obits].slice(0, MAX_OBITS), counts });
  // remove() never settles if the page asks "Leave site?" and the user stays,
  // so do not let it hold up the queue.
  await Promise.race([
    chrome.tabs.remove(id).catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);

  // Still open: nobody died, so print a retraction.
  if (await findTab(id)) {
    await chrome.storage.local.set({ obits });
    await updateRecords((records) => {
      if (records[id]) records[id].lastActive = Date.now();
    });
    return;
  }
  await updateRecords((records) => { delete records[id]; });
}

// Chrome's own favicon cache: no request ever leaves the computer.
async function readFavicon(pageUrl) {
  if (!pageUrl) return '';
  try {
    const url = new URL(chrome.runtime.getURL('/_favicon/'));
    url.searchParams.set('pageUrl', pageUrl);
    url.searchParams.set('size', '64');
    const response = await fetch(url);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!response.ok || !bytes.length || bytes.length > 24_000) return '';
    const type = response.headers.get('content-type') || 'image/png';
    return `data:${type};base64,${btoa(String.fromCharCode(...bytes))}`;
  } catch {
    return '';
  }
}

async function resurrect(id) {
  const { obits = [] } = await chrome.storage.local.get('obits');
  const obit = obits.find((o) => o.id === id);
  if (!obit) throw new Error('That obituary is no longer in the archive.');
  await chrome.tabs.create({ url: obit.url });
  obit.resurrectedAt = Date.now();
  await chrome.storage.local.set({ obits });
}

// ---------- events ----------

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    const now = Date.now();
    enqueue(() => chrome.storage.local.set({ days: DEFAULT_DAYS, installedAt: now, lastCheck: now }));
  }
  syncAll();
});
chrome.runtime.onStartup.addListener(syncAll);

chrome.tabs.onCreated.addListener((tab) => enqueue(() =>
  updateRecords((records, session) => { track(records, session, tab); })));

chrome.tabs.onActivated.addListener(({ tabId }) => enqueue(async () => {
  const tab = await findTab(tabId);
  if (!tab) return;
  await updateRecords((records, session) => {
    track(records, session, tab);
    touchActive(records, tab);
  });
}));

chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (!info.url && info.pinned === undefined && info.audible === undefined) return;
  enqueue(() => updateRecords((records, session) => {
    const record = track(records, session, tab);
    if (info.url) record.url = info.url;
    // Unpinned, or the music stopped: the clock starts from here.
    if (info.pinned !== undefined || info.audible !== undefined) record.lastActive = Date.now();
  }));
});

chrome.tabs.onAttached.addListener((tabId, { newWindowId }) => enqueue(() =>
  updateRecords((records) => { if (records[tabId]) records[tabId].windowId = newWindowId; })));

chrome.tabs.onReplaced.addListener((addedId, removedId) => enqueue(() =>
  updateRecords((records) => {
    if (!records[removedId]) return;
    records[addedId] = records[removedId];
    delete records[removedId];
  })));

chrome.tabs.onRemoved.addListener((tabId, { isWindowClosing }) => {
  // A closing window may be the whole browser quitting. Keep the record so the
  // tab can reclaim it after a restore; the next rounds tidy up otherwise.
  if (isWindowClosing) return;
  enqueue(() => updateRecords((records) => { delete records[tabId]; }));
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) enqueue(makeRounds);
});
chrome.alarms.get(ALARM).then((alarm) => {
  if (!alarm) chrome.alarms.create(ALARM, { periodInMinutes: PERIOD_MIN });
});

chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  if (message?.type !== 'resurrect') return;
  enqueue(() => resurrect(message.id)).then(
    () => reply({ ok: true }),
    (error) => reply({ ok: false, error: error.message }));
  return true;
});
