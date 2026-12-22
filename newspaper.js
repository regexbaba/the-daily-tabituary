import { DAY, DEFAULT_DAYS, clampDays, dayKey, deathsToday, plural } from './shared.js';
import { compose } from './obituaries.js';
import { halftone } from './halftone.js';
import { saveAsImage } from './export.js';

const FRONT_PAGE_SIZE = 6; // smaller obituaries next to the lead story
const $ = (id) => document.getElementById(id);

const longDate = (time) => new Date(time).toLocaleDateString('en-US',
  { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const shortTime = (time) => new Date(time).toLocaleString('en-US',
  { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// Page titles are untrusted, so all text goes in as text nodes, never as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((child) => child != null));
  return node;
}

function resurrectButton(obit, className) {
  const button = el('button', { type: 'button', className: `button ${className}` },
    obit.resurrectedAt ? 'Resurrect again' : 'Resurrect');
  button.dataset.id = obit.id;
  button.addEventListener('click', async () => {
    button.disabled = true;
    const answer = await chrome.runtime.sendMessage({ type: 'resurrect', id: obit.id })
      .catch((error) => ({ ok: false, error: error.message }));
    button.disabled = false;
    if (!answer?.ok) $('status').textContent = `The tab could not be reopened. ${answer?.error ?? ''}`;
  });
  return button;
}

const risenNote = (obit) => obit.resurrectedAt
  ? el('p', { className: 'risen' }, `Correction: this tab rose again on ${shortTime(obit.resurrectedAt)}.`)
  : null;

const who = (text) => el('p', { className: 'who' },
  el('b', {}, text.name), ' ', el('span', {}, `of ${text.site}, aged ${text.age}`));

function headstone(content, caption) {
  return el('figure', { className: 'portrait' },
    el('div', { className: 'stone' }, content),
    el('div', { className: 'plinth' }),
    el('figcaption', {}, caption));
}

function leadStory(obit) {
  const text = compose(obit);
  return [
    headstone(halftone(obit.favicon), `The deceased in happier times. Died ${shortTime(obit.closedAt)}.`),
    el('div', {},
      el('h2', {}, text.headline),
      who(text),
      el('div', { className: 'story' },
        el('p', {}, text.opening),
        el('p', {}, `${text.life} ${text.moreLife}`),
        el('p', {}, `${text.lastSeen} ${text.cause}`),
        el('p', {}, `${text.survivors} ${text.farewell}`)),
      risenNote(obit),
      resurrectButton(obit, 'rose')),
  ];
}

function emptyStory(days) {
  return [
    headstone(el('span', { className: 'vacant' }, 'This space', el('br'), 'reserved'), 'Awaiting its first resident.'),
    el('div', {},
      el('h2', {}, 'No deaths to report'),
      el('p', { className: 'who' }, 'All tabs are accounted for. Our reporters are standing by, dressed in black.'),
      el('div', { className: 'story' },
        el('p', {}, `When a tab goes unvisited for ${plural(days, 'day')}, it will be closed and its obituary will run on this page.`),
        el('p', {}, 'You can bring any of them back with its Resurrect button. To change the waiting period, click the Daily Tabituary icon in the toolbar.'))),
  ];
}

function smallObit(obit) {
  const text = compose(obit);
  const line = who(text);
  const icon = el('span', { className: 'mini-stone' });
  if (obit.favicon) icon.append(el('img', { src: obit.favicon, alt: '' }));
  line.replaceChildren(icon, el('span', { style: 'all: unset' }, ...line.childNodes));
  return el('article', { className: 'obit' },
    el('h3', {}, text.headline),
    line,
    el('p', {}, `${text.opening} ${text.life} ${text.survivors} ${text.farewell}`),
    risenNote(obit),
    resurrectButton(obit, 'outline'));
}

const notice = (days) => el('article', { className: 'obit' },
  el('h3', {}, 'A notice to the living'),
  el('p', { style: 'margin-top: 10px' },
    `Tabs left unvisited for ${plural(days, 'day')} will be closed and written about. `
    + 'Pinned tabs, tabs playing audio and the tab you are looking at are under the protection of this newspaper.'));

function fillColumns(container, articles) {
  container.style.setProperty('--count', Math.min(articles.length, 3));
  container.replaceChildren(...articles);
}

function archive(obits) {
  const byDay = Map.groupBy
    ? Map.groupBy(obits, (o) => dayKey(o.closedAt))
    : obits.reduce((map, o) => map.set(dayKey(o.closedAt), [...(map.get(dayKey(o.closedAt)) ?? []), o]), new Map());
  return [...byDay.values()].flatMap((group) => {
    const columns = el('div', { className: 'columns' });
    fillColumns(columns, group.map(smallObit));
    return [el('div', { className: 'double-rule' }),
      el('h2', {}, `Also departed ${longDate(group[0].closedAt)}`), columns];
  });
}

async function render() {
  const { obits = [], days: savedDays, installedAt = Date.now() } =
    await chrome.storage.local.get(['obits', 'days', 'installedAt']);
  const days = clampDays(savedDays ?? DEFAULT_DAYS);
  const now = Date.now();

  $('issue').textContent = `No. ${Math.floor((now - installedAt) / DAY) + 1}`;
  $('date').textContent = longDate(now);
  $('toll').textContent = `${plural(deathsToday(obits, now), 'death')} today`;

  // The lead is the longest life among the latest day's dead.
  const latest = obits.filter((o) => dayKey(o.closedAt) === dayKey(obits[0].closedAt));
  const lead = latest.reduce((best, o) =>
    !best || o.closedAt - o.openedAt > best.closedAt - best.openedAt ? o : best, null);
  const rest = obits.filter((o) => o !== lead);

  const focused = document.activeElement?.dataset?.id;
  $('lead').replaceChildren(...(lead ? leadStory(lead) : emptyStory(days)));
  $('columns').hidden = !lead;
  fillColumns($('columns'), [...rest.slice(0, FRONT_PAGE_SIZE).map(smallObit), notice(days)]);
  $('actions').hidden = !lead;
  $('archive').replaceChildren(...archive(rest.slice(FRONT_PAGE_SIZE)));
  if (focused) document.querySelector(`[data-id="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
}

$('save').addEventListener('click', async () => {
  $('save').disabled = true;
  $('status').textContent = 'Stopping the presses…';
  try {
    const day = new Date();
    const stamp = [day.getFullYear(), day.getMonth() + 1, day.getDate()]
      .map((n) => String(n).padStart(2, '0')).join('-');
    await saveAsImage($('front-page'), `daily-tabituary-${stamp}.png`);
    $('status').textContent = 'Saved to your downloads.';
  } catch (error) {
    console.error(error);
    $('status').textContent = 'The image could not be made. Reload this page and try again.';
  } finally {
    $('save').disabled = false;
  }
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.obits || changes.days) render();
});
render();
