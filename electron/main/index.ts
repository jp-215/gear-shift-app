import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { FORWARD } from '../../shared/gears'
import { openLink } from './link'

const WIDTH = 380
// Room for the Remix chat to the left of the shifter.
const WIDE = 804
const HEIGHT = 640
const MAX_BRIEF = 20_000
// Long enough to see the engine stop.
const FAREWELL_MS = 1200

// The right edge of the right-hand display, centred top to bottom.
function dockedBounds(width: number) {
  const areas = screen.getAllDisplays().map(display => display.workArea)
  const area = areas.reduce((a, b) => (b.x + b.width > a.x + a.width ? b : a))
  return {
    x: area.x + area.width - width,
    y: area.y + Math.max(0, Math.round((area.height - HEIGHT) / 2)),
    width,
    height: HEIGHT,
  }
}

function openShifter() {
  let width = WIDTH
  const window = new BrowserWindow({
    ...dockedBounds(width),
    title: 'Gear Shift',
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      preload: join(import.meta.dirname, '../preload/index.cjs'),
    },
  })
  window.once('ready-to-show', () => window.show())
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', event => event.preventDefault())

  const dock = () => window.setBounds(dockedBounds(width))
  screen.on('display-added', dock)
  screen.on('display-removed', dock)
  screen.on('display-metrics-changed', dock)
  window.webContents.ipc.on('frame:wide', (_, isWide) => {
    width = isWide === true ? WIDE : WIDTH
    dock()
  })
  // Clicks on the see-through parts belong to whatever is behind them.
  window.webContents.ipc.on('frame:solid', (_, isSolid) => {
    window.setIgnoreMouseEvents(isSolid !== true, { forward: true })
  })
  window.on('closed', () => {
    screen.off('display-added', dock)
    screen.off('display-removed', dock)
    screen.off('display-metrics-changed', dock)
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) void window.loadURL(devUrl)
  else void window.loadFile(join(import.meta.dirname, '../renderer/index.html'))
  return window
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  let shifter: BrowserWindow | undefined
  app.on('second-instance', () => shifter?.focus())
  app.on('window-all-closed', () => app.quit())
  void app.whenReady().then(async () => {
    const link = openLink({
      socketPath: process.env['GEAR_SHIFT_SOCKET'] ?? join(app.getPath('home'), '.gear-shift', 'gear.sock'),
      onView: view => {
        if (shifter && !shifter.isDestroyed()) shifter.webContents.send('link:changed', view)
      },
      onEnd: () => setTimeout(() => app.quit(), FAREWELL_MS),
    })
    await link.ready
    ipcMain.handle('link:view', () => link.view())
    ipcMain.handle('link:attach', (_, id) => link.attach(String(id)))
    ipcMain.handle('link:shift', (_, asked, isReverse) => {
      const gear = FORWARD.find(known => known === asked)
      return gear
        ? link.shift(gear, isReverse === true)
        : { isDone: false, message: 'There is no such gear' }
    })
    ipcMain.handle('link:remix', (_, brief) => {
      const text = String(brief).trim()
      if (!text) return { isDone: false, message: 'Type a brief first' }
      if (text.length > MAX_BRIEF) return { isDone: false, message: 'That brief is too long' }
      return link.remix(text)
    })
    app.on('will-quit', () => link.close())
    shifter = openShifter()
  })
}
