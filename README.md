# Gear Shift

A gear stick on the right edge of your screen that changes the model of an open Claude Code session.

| Gear | Model |
| --- | --- |
| 1 | Haiku 5.5 |
| 2 | Sonnet 5.6 |
| 3 | Opus 5.6 |
| 4 | Fable 5.2 |
| R | The model before this one, and rewinds your last prompt with its reply |

## Run it

```sh
npm install
npm run connect   # once: installs the Claude Code plugin from this folder
npm start         # or `npm run dev` while working on it
```

New Claude Code sessions connect by themselves. In one that was already open, type `/reload-plugins`.

Drag the stick, click a gear, or press 1–4 and R while the window has focus.

## Good to know

- Reverse rewinds the conversation only. Files Claude changed stay as they are.
- A shift made while Claude is working happens when it finishes.
- In a long conversation Claude Code may ask you to confirm the switch in the terminal, because it uses more tokens.
- `/model` also saves your pick as the default for new sessions.
- Closing the session closes the app. `/clear` does not.

## How it works

`plugin/` runs inside Claude Code and calls the app over a Unix socket in `~/.gear-shift`, which only your user can open.
The app sends a gear; the plugin decides which command that runs. Nothing leaves your Mac.

`npm test` and `npm run typecheck` check the code. To remove the plugin: `claude plugin uninstall gear-shift@gear-shift-local`.
