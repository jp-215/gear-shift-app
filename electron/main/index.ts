import { join } from 'node:path'
import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { SIZES } from '../../shared/frame'
import { FORWARD } from '../../shared/gears'
import { openLink } from './link'

const MARGIN = 12
const MAX_BRIEF = 20_000
// Long enough to see the engine stop.
const FAREWELL_MS = 1200

// Centred down the right-hand display, at the given size.
function dockedBounds(size: { width: number; height: number }) {
  const areas = screen.getAllDisplays().map(display => display.workArea)
  const area = areas.reduce((a, b) => (b.x + b.width > a.x + a.width ? b : a))
  return {
    x: area.x + area.width - size.width - MARGIN,
    y: area.y + Math.round((area.height - size.height) / 2),
    ...size,
  }
}

function isOnScreen(at: { x: number; y: number; width: number; height: number }) {
  return screen
    .getAllDisplays()
    .some(({ workArea: a }) => at.x < a.x + a.width && at.x + at.width > a.x && at.y < a.y + a.height && at.y + at.height > a.y)
}

function openShifter() {
  let size = SIZES.gate
  const window = new BrowserWindow({
    ...dockedBounds(size),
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

  // Moves it back only when a display change has left it off every screen.
  const dock = () => {
    if (!isOnScreen(window.getBounds())) window.setBounds(dockedBounds(size))
  }
  screen.on('display-added', dock)
  screen.on('display-removed', dock)
  screen.on('display-metrics-changed', dock)
  // Resizes for what is showing. The right edge stays put, so the gear shift does not jump.
  window.webContents.ipc.on('frame:view', (_, view) => {
    size = view === 'full' ? SIZES.full : view === 'remix' ? SIZES.remix : SIZES.gate
    const at = window.getBounds()
    window.setBounds({
      x: at.x + at.width - size.width,
      y: at.y + Math.round((at.height - size.height) / 2),
      ...size,
    })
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
    ipcMain.handle('link:shift', (_, asked) => {
      const gear = FORWARD.find(known => known === asked)
      return gear
        ? link.shift(gear)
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
