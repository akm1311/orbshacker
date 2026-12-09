# Discord Quest Completer (Console Script)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE.md)
[![Platform: macOS & Windows](https://img.shields.io/badge/Platform-macOS%20%7C%20Windows-blue.svg)](#)
[![Discord Client](https://img.shields.io/badge/Discord-Desktop%20Console-5865F2?logo=discord&logoColor=white)](#)

A fast, lightweight Discord Quest automation suite running directly inside the Discord desktop client console on **macOS** and **Windows**.

No fake executable binaries (`.exe`). No background spoofers. Just paste into Discord's developer console and watch your quests complete automatically *(see [Step 2](#step-2-optional-start-orion-relay-for-in-activity-achievement-quests) if you are running `ACHIEVEMENT_IN_ACTIVITY` quests)*.

<p align="center">
  <img src="./assets/preview.jpg" alt="Orion Discord Quest Completer Interface" width="380" />
</p>

---

## ⚡ Features

- **🎮 Parallel Game Quest Execution (`NEW`)**:
  - Run multiple game quests **simultaneously in parallel** (default 15 concurrent, uncapped).
  - Instead of waiting 15 mins for Game A + 15 mins for Game B + 15 mins for Game C (45 mins total), all games run and finish together in a single **15-minute window**!
- **🌐 Supports All 5 Discord Quest Types**:
  - 🎮 **Play Game** (`PLAY_ON_DESKTOP`) – patches Discord's internal `RunningGameStore` with verified Application IDs so Discord dispatches authentic heartbeats.
  - 📺 **Stream Game** (`STREAM_ON_DESKTOP`) – simulates active broadcast stream to friends.
  - 🎬 **Watch Video** (`WATCH_VIDEO`) – sends instant completion progress in ~1 second.
  - 🎤 **Activity Quests** (`PLAY_ACTIVITY`) – simulates participation in voice activities.
  - 🏆 **In-Activity Achievements** (`ACHIEVEMENT_IN_ACTIVITY`) – fulfills milestone criteria automatically via the Discord Says OAuth flow *(requires the local `tools/orion-relay.mjs` helper running; see below)*.
- **✨ Full Lifecycle Automation**:
  - **Auto-Enroll**: Automatically discovers and accepts all available quests.
  - **Auto-Claim**: Immediately claims in-game items, cosmetics, or Discord Orbs upon completion.
  - **Audio Cue on Completion**: Plays an instant audio chime notification when quests finish (enabled by default).
- **🖥️ Native Interactive UI & Quick Controls**:
  - Renders a clean, responsive modal directly inside Discord with real-time progress bars, individual quest checkboxes, reward filters, and settings toggles.
  - **Live Settings Drawer (⚙️)**: Easily change max concurrency, toggle sound, configure random cycle delays, or toggle auto-enrollment and auto-claim on the fly.
  - **Floating Unhide Pill & Hotkey**: Minimize the UI anytime; restore it with the floating `[⚡ Orion]` pill button or press <kbd>Shift</kbd> + <kbd>.</kbd> (or <kbd>&gt;</kbd>).
  - **Direct Discord Quests Tab Navigation**: Jump straight to Discord's `/quest-home` tab with a single click (🧭 icon) to view or claim completed rewards.
- **🍏 Cross-Platform (macOS & Windows)**:
  - Works identically on macOS (Apple Silicon & Intel) and Windows 10/11.

---

## 🚀 Quick Start Guide

### Step 1: Enable Discord DevTools (One-Time Setup)

DevTools allows you to open the developer console inside Discord.

You can enable it automatically by running the included helper script:
```bash
python enable_devtools.py
```

*Or enable it manually:*
- **Windows**: Add `"DANGEROUS_ENABLE_DEVTOOLS_ONLY_ENABLE_IF_YOU_KNOW_WHAT_YOURE_DOING": true` to `%APPDATA%\discord\settings.json`.
- **macOS**: Add `"DANGEROUS_ENABLE_DEVTOOLS_ONLY_ENABLE_IF_YOU_KNOW_WHAT_YOURE_DOING": true` to `~/Library/Application Support/discord/settings.json`.

*(If you use client extensions like Vencord or BetterDiscord, DevTools is already enabled by default).*

> [!NOTE]
> Make sure to restart Discord completely (<kbd>Cmd</kbd> + <kbd>Q</kbd> on macOS or right-click System Tray → Quit on Windows) after enabling DevTools.

---

### Step 2: (Optional) Start Orion Relay for In-Activity Achievement Quests

> [!IMPORTANT]
> **Required for `ACHIEVEMENT_IN_ACTIVITY` ("Launch Quest") quests:**
> Play, Stream, Watch Video, and standard Voice Activity quests work zero-install directly in the Discord console. However, **In-Activity Achievement quests** (`ACHIEVEMENT_IN_ACTIVITY`) authenticate against `*.discordsays.com`, which Discord's Content Security Policy (CSP) blocks from the main console context.
>
> Without the local relay running, `ACHIEVEMENT_IN_ACTIVITY` quests will fail with a CSP block and be skipped.

Before running the console script, start [`tools/orion-relay.mjs`](./tools/orion-relay.mjs) in a terminal using **Bun** or **Node.js (v18+)** and leave it open until those quests finish:

```bash
bun tools/orion-relay.mjs
# or
node tools/orion-relay.mjs
```

Orion automatically detects the relay on `[http://127.0.0.1:43210](http://127.0.0.1:43210)` and proxies the `*.discordsays.com` authorization and progress calls through localhost.

---

### Step 3: Run the Script in Discord

1. Open your **Discord Desktop App**.
2. Open Developer Tools using the keyboard shortcut:
   - **macOS**: <kbd>Cmd</kbd> + <kbd>Option</kbd> + <kbd>I</kbd>
   - **Windows / Linux**: <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>I</kbd>
3. Switch to the **Console** tab at the top of the DevTools panel.
4. Copy the entire contents of [`quest_script.js`](./quest_script.js), paste it into the console, and press <kbd>Enter</kbd> (or <kbd>Return</kbd> on Mac).
5. The **Quest Completer** window will appear directly in your Discord app:
   - Select the quests you want to complete.
   - Leave **"Run Game Quests in Parallel (Multi-Game)"** enabled to finish them all at once.
   - Click **Start** and let it run! *(Approve the OAuth prompt if running an `ACHIEVEMENT_IN_ACTIVITY` quest; Orion revokes the token immediately after completion.)*

---

## 📊 Comparison: In-Client Script vs Legacy `.exe` Spoofers

| Feature | In-Client Console Script (`quest_script.js`) | Legacy External Spoofers |
| :--- | :---: | :---: |
| **macOS Support** | ✅ Native macOS support | ❌ Windows only |
| **Parallel Game Tasks** | ✅ Uncapped (default 15 games simultaneously) | ❌ One game at a time |
| **Video Quest Speed** | ✅ Instant (~1 second) | ❌ Not supported |
| **Unlisted Executable Games (e.g. FC 27)** | ✅ Full support via App ID | ❌ Fails (Discord DB lacks `.exe`) |
| **Activity & Achievement Quests** | ✅ Voice & Activity support *(via local relay)* | ❌ Fails |
| **Disk Clutter** | ✅ Zero fake `.exe` files created | ❌ Creates copies of `.exe` on Desktop |
| **Auto-Claim Rewards** | ✅ Automatic instant claim | ❌ Manual claim required |

---

## 📁 Repository Structure

```text
├── quest_script.js          # Main Discord console quest completer script
├── enable_devtools.py       # Cross-platform utility to toggle Discord DevTools
├── tools/
│   └── orion-relay.mjs      # Localhost proxy to bypass CSP for ACHIEVEMENT_IN_ACTIVITY quests
├── assets/                  # Screenshots & interface previews
├── .agents/                 # Operating standards & project architecture context
│   ├── agents.md
│   └── project-context.md
├── CONTRIBUTING.md          # Contribution guidelines & architecture standards
├── README.md                # Documentation & usage guide
└── LICENSE.md               # MIT License
```

---

## ⚖️ License

This project is licensed under the [MIT License](./LICENSE.md).

---

## ⚠️ Disclaimer

This tool interacts with Discord client internals and is provided strictly for educational purposes and protocol research. Use in compliance with applicable terms of service.


### Quest availability refresh
The header refresh button reads the quest list already held in Discord's local QuestStore and opens or updates Orion's compact availability snapshot. It does not make a server request. Incomplete, unexpired quests appear once: quests with task cards remain represented by those cards, while other eligible quests appear in the list. Failed or skipped but still incomplete quests remain visible with a manual-completion status. Empty stores and stores with no eligible quests have separate messages.

Automatic discovery keeps its four-hour cadence. It updates an open snapshot and logs a short notice only when newly eligible quests appear; manual refresh always displays the current local snapshot and writes one concise diagnostic line. Refresh does not modify the picker or task lifecycle, retry work, or trigger enrollment or reward actions.
