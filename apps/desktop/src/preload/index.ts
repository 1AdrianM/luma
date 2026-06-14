import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  selectFolder: () => ipcRenderer.invoke('dialog:openDirectory'),
  openFile: (path: string) => ipcRenderer.invoke('shell:openFile', path),
  showInFolder: (path: string) => ipcRenderer.invoke('shell:showInFolder', path),
  getAppVersion: () => '0.1.0',
})
