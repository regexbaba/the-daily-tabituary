# Changes

## 1.0.1 (2026-12-22)

- Renamed from Tabituary to The Daily Tabituary, because an unrelated Chrome extension named Tabituary already existed. The GitHub repository was renamed too; GitHub redirects the old address.
- No change in behaviour. Data from 1.0.0 is kept when the files are replaced in the same folder.

## 1.0.0 (2026-12-22)

- First version: tab tracking, burial after 3 unvisited days (1 to 365), The Daily Tabituary, popup, image export.
- Only http/https tabs are buried, because Chrome cannot reliably reopen the rest.
- After the browser was closed or the computer slept, burials wait 30 minutes.
- Pages that refuse to close ("Leave site?") are kept and their obituary is retracted.
- The archive keeps the 500 most recent obituaries.
- `logo.png` is the untouched original. `assets/logo-mark.png` and the icons are the same drawing with the white background made transparent and the margin trimmed.
- Tested in Chromium and Microsoft Edge 159.
- `PRIVACY.md` added for the stores. The 128 px icon has transparent padding, as the Chrome Web Store asks.
- Store and launch material lives in `store/`, which is local only (ignored through `.git/info/exclude`).

## Next Planned Milestone

- Once Microsoft Edge Add-ons lists it, link it in the README and in the share posts, then share it.
- Edge is the only store. The owner decided against the Chrome Web Store (2026-12-22); Chrome users install from the GitHub release.

## Install locally

1. Open `chrome://extensions` and turn on Developer mode.
2. Click "Load unpacked" and choose this folder.
