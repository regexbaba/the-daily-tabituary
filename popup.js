import { DEFAULT_DAYS, MAX_DAYS, MIN_DAYS, clampDays, deathsToday, plural } from './shared.js';

const $ = (id) => document.getElementById(id);
const REST = 'Pinned, playing and active tabs are always safe.';

async function showCount() {
  const { obits = [] } = await chrome.storage.local.get('obits');
  const count = deathsToday(obits);
  $('count').textContent = count;
  $('count-label').textContent = count === 1 ? 'death today' : 'deaths today';
}

function showDays(days) {
  $('days').value = days;
  $('less').disabled = days <= MIN_DAYS;
  $('more').disabled = days >= MAX_DAYS;
}

async function setDays(value) {
  const days = clampDays(value);
  showDays(days);
  await chrome.storage.local.set({ days });
  $('saved').textContent = `Saved. Tabs now get ${plural(days, 'day')}.`;
}

$('days').addEventListener('change', () => setDays($('days').value));
$('less').addEventListener('click', () => setDays(clampDays($('days').value) - 1 || MIN_DAYS));
$('more').addEventListener('click', () => setDays(clampDays($('days').value) + 1));
$('settings').addEventListener('submit', (event) => { event.preventDefault(); setDays($('days').value); });

$('open').addEventListener('click', async () => {
  const url = chrome.runtime.getURL('newspaper.html');
  const [open] = await chrome.tabs.query({ url });
  if (open) {
    await chrome.tabs.update(open.id, { active: true });
    await chrome.windows.update(open.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url });
  }
  window.close();
});

chrome.storage.onChanged.addListener((changes) => { if (changes.obits) showCount(); });
const { days } = await chrome.storage.local.get('days');
showDays(clampDays(days ?? DEFAULT_DAYS));
$('saved').textContent = REST;
showCount();
