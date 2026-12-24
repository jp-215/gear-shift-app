import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { FrameApi } from '../../shared/frame'
import type { LinkApi, LinkView } from '../../shared/link'

const api: LinkApi = {
  view: () => ipcRenderer.invoke('link:view'),
  onView: listener => {
    const hear = (_: IpcRendererEvent, view: LinkView) => listener(view)
    ipcRenderer.on('link:changed', hear)
    return () => ipcRenderer.off('link:changed', hear)
  },
  attach: sessionId => ipcRenderer.invoke('link:attach', sessionId),
  shift: (gear, isReverse) => ipcRenderer.invoke('link:shift', gear, isReverse),
  remix: brief => ipcRenderer.invoke('link:remix', brief),
}

contextBridge.exposeInMainWorld('gearShift', api)

const frame: FrameApi = {
  setWide: isWide => ipcRenderer.send('frame:wide', isWide),
  setSolid: isSolid => ipcRenderer.send('frame:solid', isSolid),
}

contextBridge.exposeInMainWorld('gearFrame', frame)
