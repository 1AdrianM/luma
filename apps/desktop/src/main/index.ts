import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import { join } from 'node:path'
import { spawn, ChildProcess } from 'node:child_process'

let mainWindow: BrowserWindow | null = null
let backendProcess: ChildProcess | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    titleBarStyle: 'hidden',
    backgroundColor: '#09090b', // zinc-950
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// IPC Handlers
ipcMain.handle('dialog:openDirectory', async () => {
  if (!mainWindow) return null
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  })
  if (canceled) {
    return null
  } else {
    return filePaths[0]
  }
})

ipcMain.handle('shell:openFile', async (event, path) => {
  await shell.openPath(path)
})

ipcMain.handle('shell:showInFolder', async (event, path) => {
  shell.showItemInFolder(path)
})

function startBackend() {
  // In development, we assume the backend is started manually or via script
  if (process.env.NODE_ENV === 'production') {
    const jarPath = join(process.resourcesPath, 'core-api.jar')
    backendProcess = spawn('java', ['-jar', jarPath])
    
    backendProcess.stdout?.on('data', (data) => {
      console.log(`Backend: ${data}`)
    })
    
    backendProcess.stderr?.on('data', (data) => {
      console.error(`Backend Error: ${data}`)
    })
  }
}

app.whenReady().then(() => {
  startBackend()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  if (backendProcess) {
    backendProcess.kill()
  }
})
