# Gear Shift

A race-car cockpit in the bottom right corner of your screen, with a gear stick that changes the model of an open Claude Code session.

| Gear | Model |
| --- | --- |
| 1 | Haiku 5.5 |
| 2 | Sonnet 5.6 |
| 3 | Opus 5.6 |
| 4 | Fable 5.2 |
| Remix (M) | The same model, plus a sub team: type a brief in the chat beside the stick |

## Screens

<p align="center">
  <img src="app/public/screenshots/gear-shift.png" alt="The gear shift with its session dropdown and status line" width="276">
  <img src="app/public/screenshots/remix-chat.png" alt="Remix chat beside the gear shift, with the planner, builder and reviewer" width="332">
</p>
<p align="center">
  <img src="app/public/screenshots/remix-conversation.png" alt="Remix conversation with Claude's replies" width="380">
  <img src="app/public/screenshots/simulation.png" alt="The full cockpit with the race simulation, the track map and the gear shift" width="380">
</p>

## Run it

```sh
npm install
npm run connect   # once: installs the Claude Code plugin from this folder
npm start         # or `npm run dev` while working on it
```

New Claude Code sessions connect by themselves. In one that was already open, type `/reload-plugins`.

It opens as the gear shift alone, with a dropdown to pick which Claude Code session it drives; "Show full screen" adds the race. Drag the stick, click a gear, or press 1–4 and M while the window has focus. Hold W or ↑ to push and S or ↓ to brake, or hold the Push and Brake pedals.

## Good to know

- A shift made while Claude is working happens when it finishes.
- In a long conversation Claude Code may ask you to confirm the switch in the terminal, because it uses more tokens.
- `/model` also saves your pick as the default for new sessions.
- Remix runs in your session: progress shows in the chat, the full answer and any permission questions in the terminal. Shifting out closes the chat, not the work.
- You can also start the team from the terminal with `/gear-shift:remix <brief>`.
- Closing the session closes the app. `/clear` does not.

## Layout

```
app/                    the window (React)
  components/<name>/    one folder each: <Name>.jsx, <Name>.css, <Name>.test.jsx
  hooks/                state and behaviour the components share
  services/             calls to the Claude Code session, and sounds
  public/artifacts/     files the window loads as they are
electron/               the desktop side: main process and preload script
shared/                 gears and message types used by both sides
plugin/                 what runs inside Claude Code
  agents/               the planner, builder and reviewer subagents
  skills/remix/         the command that runs the team
  hooks/                the link to the app
```

## How it works

`plugin/` runs inside Claude Code and calls the app over a Unix socket in `~/.gear-shift`, which only your user can open.
The app sends a gear or a Remix brief; the plugin decides which command that runs. Nothing but your normal Claude use leaves your Mac.

The plugin also adds three subagents to your sessions: `gear-shift:planner`, `gear-shift:builder` and `gear-shift:reviewer`.
They run on the session's model, so the gear you pick applies to them too.

`npm test` and `npm run typecheck` check the code. To remove the plugin: `claude plugin uninstall gear-shift@gear-shift-local`.
