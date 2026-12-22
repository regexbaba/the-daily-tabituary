# Changes

## 1.0.0 (2026-12-22)

- First version: tab tracking, burial after 3 unvisited days (1 to 365), The Daily Tabituary, popup, image export.
- Only http/https tabs are buried, because Chrome cannot reliably reopen the rest.
- After the browser was closed or the computer slept, burials wait 30 minutes.
- Pages that refuse to close ("Leave site?") are kept and their obituary is retracted.
- The archive keeps the 500 most recent obituaries.
- `logo.png` is the untouched original. `assets/logo-mark.png` and the icons are the same drawing with the white background made transparent and the margin trimmed.

## Install locally

1. Open `chrome://extensions` and turn on Developer mode.
2. Click "Load unpacked" and choose this folder.
