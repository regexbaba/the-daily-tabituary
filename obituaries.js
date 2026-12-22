// All obituaries are assembled here from local templates.
// Placeholders: {name} tab title, {site} host, {age} lifespan, {idle} time
// since last visit, {survivors} tabs still open.
import { duration, plural } from './shared.js';

const HOSTS = {
  youtube: ['youtube.com', 'youtu.be'],
  github: ['github.com'],
  reddit: ['reddit.com', 'redd.it'],
  wikipedia: ['wikipedia.org'],
};

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'parts unknown'; }
}

export function kindOf(url) {
  const host = hostOf(url);
  for (const [kind, domains] of Object.entries(HOSTS)) {
    if (domains.some((d) => host === d || host.endsWith(`.${d}`))) return kind;
  }
  // amazon.com, amazon.co.uk, amazon.com.tr, smile.amazon.de...
  if (/^(smile\.|m\.)?amazon\.(com?\.)?[a-z]{2,3}$/.test(host)) return 'amazon';
  return 'other';
}

const SUFFIX = {
  youtube: /\s+-\s+YouTube$/i,
  github: /^GitHub - |\s+·\s+GitHub$/gi,
  reddit: /\s+[:|-]\s+(r\/\w+|reddit.*)$/i,
  wikipedia: /\s+[-–—]\s+(Wikipedia|Vikipedi|Wikipédia|Wikipedie).*$/i,
  amazon: /^Amazon\.[a-z.]+\s*:\s*/i,
};

export function nameOf({ title, kind }) {
  const name = title.replace(/^\(\d+\+?\)\s*/, '').replace(SUFFIX[kind] ?? /$^/, '').trim() || title;
  return name.length > 110 ? `${name.slice(0, 107).trimEnd()}…` : name;
}

const TEMPLATES = {
  youtube: {
    headlines: [
      'Video dies before anyone skips the ad',
      '“Watch later” declared a legal fiction',
      'Tab buffers for the last time',
      'Autoplay finally stops for one of our own',
      'It leaves behind a like it never got',
      'Viewer promised to finish it, viewer lied',
    ],
    openings: [
      '“{name}” stopped playing for good after {age} on this earth, most of it paused.',
      'The YouTube community is asked to observe a five-second silence, skippable, for “{name}”.',
      'After {age} of waiting for someone to press play, “{name}” has reached the end of its progress bar.',
      '“{name}”, a video of tremendous promise and no viewers in this household, has died.',
    ],
    lives: [
      'It was opened with real enthusiasm, watched for eleven seconds, and then set aside for a moment that never came.',
      'Friends say it was always recommending things. Nobody asked it to. It could not help itself.',
      'In its final hours it is believed to have whispered, “Don’t forget to like and subscribe.” Nobody had done either.',
      'Its thumbnail showed a man looking extremely shocked. He was right to be.',
      'It once dreamed of being watched at normal speed.',
    ],
    causes: [
      'The cause of death was a second, shorter video.',
      'Doctors blame the sidebar, which had been showing it better-looking videos for days.',
      'It died as it lived: at 144p.',
    ],
    farewells: [
      'In lieu of flowers, please turn off autoplay.',
      'The service will begin after two unskippable ads.',
      'Comments on this obituary have been turned off.',
    ],
  },
  github: {
    headlines: [
      'Repository starred, never cloned, now gone',
      'Tab closed as “not planned”',
      'It worked on its own machine until the end',
      'Final commit: “fix everything, for real this time”',
      'Open source, closed casket',
      'Merge conflict with destiny proves fatal',
    ],
    openings: [
      '“{name}” was closed without review after {age}. No maintainers were available for comment.',
      'It is with a failing build that we announce the death of “{name}”, aged {age}.',
      '“{name}” has been merged into the great main branch in the sky.',
      'After {age} with no activity, “{name}” was marked stale by a bot, and then by God.',
    ],
    lives: [
      'It was opened by a developer who intended to read the documentation. There was no documentation.',
      'It leaves behind 47 open issues, one of which was yours.',
      'Its README promised a “quick start”. Nobody ever started, quickly or otherwise.',
      'Colleagues remember it as well structured, thoughtfully commented, and completely ignored.',
      'It asked only for a small pull request. It was offered a star.',
    ],
    causes: [
      'The cause of death was a dependency of a dependency.',
      'An autopsy found node_modules in every major organ.',
      'The coroner could not reproduce the issue and closed the case.',
    ],
    farewells: [
      'Mourners may fork the coffin.',
      'It will be buried six feet under, with force.',
      'The will is available under the MIT licence.',
    ],
  },
  reddit: {
    headlines: [
      'Thread locked by the highest moderator',
      'Local tab [removed]',
      'Last seen arguing with a stranger about soup',
      'It read the comments, and look what happened',
      'Am I the villain for closing this tab? Yes',
      'Beloved thread dies at 3 a.m., as it lived',
    ],
    openings: [
      '“{name}” was downvoted by time itself, aged {age}.',
      'Edit: “{name}” has died. Edit 2: thank you for the condolences, this blew up.',
      '“{name}” has gone to the front page of somewhere else after {age} among us.',
      'Long-time lurker, first-time corpse: “{name}” was found dead in a background window.',
    ],
    lives: [
      'It was opened for one useful answer. The answer was “never mind, fixed it”, with no further details.',
      'It taught this household a great deal about a topic nobody here had asked about.',
      'The original poster never came back with an update. Neither did you.',
      'It held 1,400 comments, of which 1,399 were the same joke.',
      'It is remembered for being confidently wrong, at length, with sources.',
    ],
    causes: [
      'The top comment has diagnosed the cause of death. The top comment is not a doctor.',
      'Everyone in the thread agrees it should have left him years ago.',
      'It succumbed to a hot take left untreated.',
    ],
    farewells: [
      'Please pay your respects by pressing F.',
      'Its karma will be divided equally among its reposts.',
      'The wake will be held in the comments. Sort by controversial.',
    ],
  },
  amazon: {
    headlines: [
      'Shopper “just looking” leaves product to die',
      'Added to cart, never to heart',
      'It would have arrived tomorrow',
      'Customers who buried this also buried these',
      'Would-be impulse buy outlives the impulse',
      'Only 1 left in stock, and now none',
    ],
    openings: [
      '“{name}” was returned to its maker, within the 30-day window.',
      'After {age} of being almost purchased, “{name}” has been permanently removed from the basket of life.',
      '“{name}” is out for delivery to a better place.',
      'The family of “{name}” confirms it passed away {age} after you said you would think about it.',
    ],
    lives: [
      'It was compared with eleven nearly identical products and lost to all of them, then so did they.',
      'Its reviews were glowing. One was four stars because the box was dented.',
      'It had already pictured itself in your kitchen.',
      'You read every one-star review it ever received, and stayed up late to do it.',
      'It belonged to a brand whose name was seven capital letters in no particular order.',
    ],
    causes: [
      'The cause of death was checking the price of shipping.',
      'Investigators point to a bank balance seen at 11:52 p.m.',
      'It died of a broken promise, sold separately.',
    ],
    farewells: [
      'It will be buried in a box eleven times its size.',
      'Was this obituary helpful? Two people found it helpful.',
      'Flowers can arrive by tomorrow if you order in the next 40 minutes.',
    ],
  },
  wikipedia: {
    headlines: [
      'Rabbit hole claims another reader’s evening',
      'Notable tab dies [citation needed]',
      'Its article now begins with “was”',
      'Reader opened it to settle an argument, lost',
      'Death of tab disputed on its own talk page',
      'Fountain of knowledge runs dry at paragraph one',
    ],
    openings: [
      '“{name}” was[1] a tab. It lived for {age} and was read for one paragraph.',
      '“{name}”, not to be confused with the tab you actually needed, has died.',
      'This obituary for “{name}” is a stub. You could have helped by expanding it.',
      'The past tense has come for “{name}”, aged {age}.',
    ],
    lives: [
      'It was reached by eleven blue links from an article about cheese. Nobody can reconstruct the route.',
      'For one shining dinner party it nearly made its reader an expert.',
      'It gave freely, asked once for the price of a coffee, and was scrolled past.',
      'Its “Personal life” section was, regrettably, the only one anybody opened.',
      'Several editors dispute the neutrality of its last words.',
    ],
    causes: [
      'The cause of death is listed as [by whom?].',
      'Scholars remain divided, mostly on the talk page.',
      'It was fatally distracted by its own “See also” section.',
    ],
    farewells: [
      'See also: grief, regret, list of tabs you will never finish.',
      'Donations may be made to the banner you closed.',
      'It has been moved to the category “2020s deaths”.',
    ],
  },
  other: {
    headlines: [
      'Tab dies waiting for “later”',
      'It was only open for one quick thing',
      'Neighbouring tabs “heard nothing”',
      'Quiet tab was “no trouble”, say other tabs',
      'Owner swears they were getting to it',
      'Gone, and honestly nobody noticed',
      'Death ruled natural, for a tab',
      'It died doing what it loved: nothing',
      'Promising tab never got its second look',
      'Beloved favicon squashed beyond recognition',
    ],
    openings: [
      '“{name}” passed away quietly in the background, aged {age}.',
      'It is with moderate sadness that {site} announces the loss of “{name}”.',
      '“{name}” has closed for the last time, following {age} of loyal and largely unnoticed service.',
      'After a brave struggle with being ignored, “{name}” is gone.',
      'The end came for “{name}” between two other tabs that also do not know why they are open.',
    ],
    lives: [
      'It was opened with purpose. The purpose is no longer known.',
      'It never complained, though it did once ask about cookies.',
      'Those closest to it, meaning the tabs on either side, describe it as narrow.',
      'It spent its whole life one click from greatness and roughly forty pixels wide.',
      'It had been kept “just in case”. The case never came.',
      'It will be remembered for its title, or at least the first four letters of it.',
      'It used 300 megabytes of memory and leaves none behind.',
    ],
    causes: [
      'The cause of death was a newer tab with the same thing in it.',
      'Doctors describe the condition as acute being-on-the-left.',
      'Foul play is suspected. You are the only suspect.',
      'It simply ran out of reasons.',
    ],
    farewells: [
      'In lieu of flowers, please close a few yourself.',
      'The family requests privacy, and that you accept only essential cookies.',
      'A short service will be held in the browser history.',
      'It asked to be bookmarked. It was not.',
    ],
  },
};

const SURVIVORS = [
  'It is survived by {survivors}, and the outlook there is not good either.',
  'The tab bar is slightly wider now, and {survivors} would rather not discuss it.',
  'It is mourned by {survivors}, now sitting up very straight.',
];
const LONELY = 'It leaves no other tabs behind, which is frankly suspicious.';
const LAST_SEEN = [
  'Nobody had looked at it for {idle}.',
  'It was last visited {idle} ago, and only by accident.',
  'By the time help arrived, it had been alone for {idle}.',
];

export function compose(obit) {
  const t = TEMPLATES[obit.kind] ?? TEMPLATES.other;
  const name = nameOf(obit);
  const values = {
    name,
    site: hostOf(obit.url),
    age: duration(obit.closedAt - obit.openedAt),
    idle: duration(obit.closedAt - obit.lastActive),
    survivors: plural(obit.survivors, 'other tab'),
  };
  const fill = (text) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  // Rotating instead of rolling dice: no joke repeats until its list runs out.
  const pick = (list, offset = 0) => fill(list[(obit.n + offset) % list.length]);
  const pickAny = (list) => fill(list[obit.seq % list.length]);

  return {
    name,
    site: values.site,
    age: values.age,
    headline: pick(t.headlines),
    opening: pick(t.openings),
    life: pick(t.lives),
    moreLife: pick(t.lives, 2),
    lastSeen: pickAny(LAST_SEEN),
    cause: pick(t.causes),
    survivors: obit.survivors > 0 ? pickAny(SURVIVORS) : LONELY,
    farewell: pick(t.farewells),
  };
}
