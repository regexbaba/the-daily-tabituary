<p align="center"><img src="assets/logo-mark.png" width="150" alt="The Daily Tabituary logo: a gravestone with crossed-out eyes and a red rose"></p>

<h1 align="center">The Daily Tabituary</h1>

<p align="center">A Chrome extension that closes the tabs you forgot about<br>and gives each one a funny obituary in a vintage newspaper.</p>

![A front page of The Daily Tabituary. The lead story reads "Video dies before anyone skips the ad".](docs/front-page.png)

## What it does

- Closes tabs you have not visited for 3 days. You can choose anything from 1 to 365.
- Writes an obituary for each one, with special jokes for YouTube, GitHub, Reddit, Amazon and Wikipedia.
- Brings any tab back with its **Resurrect** button.
- Saves the front page as an image, ready to share.

It never closes pinned tabs, tabs playing audio, or the active tab.

<img src="docs/popup.png" width="320" alt="The popup, with today's death count, an Open newspaper button and the waiting period">

## Install

The Daily Tabituary is not in the browser stores yet. To install it from here:

1. Download `the-daily-tabituary-1.0.1.zip` from the [latest release](https://github.com/regexbaba/the-daily-tabituary/releases/latest) and unzip it somewhere permanent. The browser runs the extension from that folder.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder that contains `manifest.json`.

You need Chrome or Edge 120 or newer.

## Good to know

- The clock starts when you install it, so the first obituary appears after 3 days at the earliest.
- If the browser was closed or the computer was asleep, it waits 30 minutes before closing anything.
- Only `http` and `https` pages are closed.
- If a page asks "Leave site?" and stays open, its obituary is retracted.
- The archive keeps the 500 most recent obituaries.
- A resurrected tab is loaded again from its address. Unsaved text in the old tab is not recovered.

## Privacy

Everything stays in your browser. There is no server, no analytics and no AI. The obituaries come from templates in [`obituaries.js`](obituaries.js).

| Permission | Why it is needed |
|---|---|
| `tabs` | To read the title and address of a tab before closing it |
| `storage` | To remember visit times, obituaries and your setting |
| `alarms` | To check for forgotten tabs every 5 minutes |
| `favicon` | To print the site's icon next to its obituary |

Chrome may describe these as access to your browsing history. The Daily Tabituary does not run in incognito windows. The full [privacy policy](PRIVACY.md) lists everything it stores.

## Contributing

There is no build step and there are no dependencies. Edit a file, then press the reload button on `chrome://extensions`.

New jokes are the easiest contribution: add a line to the lists in [`obituaries.js`](obituaries.js).

## License

The code is under the [MIT License](LICENSE). The logo and the icons made from it are not covered by that license; all rights reserved. The Young Serif and Crimson Pro fonts are under the SIL Open Font License, included in [`assets/fonts`](assets/fonts).

The Daily Tabituary is not affiliated with Google, YouTube, GitHub, Reddit, Amazon or Wikipedia.
