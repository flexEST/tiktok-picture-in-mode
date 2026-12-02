# TikTok Floating PiP Scroller

A lightweight browser console snippet for Chrome and Edge (116+) that opens TikTok videos in a floating **Document Picture-in-Picture** window with **↑ Prev** and **↓ Next** navigation controls.

Instead of detaching TikTok's `<video>` element (which often goes black when TikTok swaps or re-renders video nodes between posts), the script mirrors the active video onto a `<canvas>` inside the PiP window while keeping playback running on the main page.

## Features

- **Floating PiP Window:** Uses the `documentPictureInPicture` API to keep a compact window above other desktop windows.
- **In-Window Navigation:** Includes **↑ Prev** and **↓ Next** buttons inside the PiP bar.
- **Keyboard & Wheel Support:** Supports `ArrowUp` / `ArrowDown` keys and mouse wheel scrolling when the PiP window is focused.
- **Black-Screen Mitigation:** Draws active video frames to a `<canvas>` rather than moving the `<video>` DOM node out of TikTok's player.

## Requirements

- Desktop **Google Chrome** or **Microsoft Edge** (version 116 or later).
- An active session on [tiktok.com](https://www.tiktok.com/).

## Usage

1. Open [tiktok.com](https://www.tiktok.com/) and start playing a video.
2. Open the browser DevTools Console:
   - **Windows / Linux:** `Ctrl` + `Shift` + `J`
   - **macOS:** `Cmd` + `Option` + `J`
3. Paste the script.js into the console and press **Enter**.
4. Click the **Open PiP Window** button in the top-left corner of the page.


- **DOM Selectors:** TikTok periodically updates its web UI attributes and button labels. If **↑ Prev** or **↓ Next** stops triggering feed navigation, the script falls back to scrolling by one viewport height.
- **Tab Visibility:** Keep the TikTok tab open and not minimized so the browser continues decoding video frames.
- **Browser Support:** `documentPictureInPicture` is not available in Safari or standard Firefox builds without flags.
- **Disclaimer:** This project is an unofficial client-side utility and is not affiliated with or endorsed by TikTok.
