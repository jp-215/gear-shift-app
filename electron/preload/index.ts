import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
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
}

contextBridge.exposeInMainWorld('gearShift', api)
