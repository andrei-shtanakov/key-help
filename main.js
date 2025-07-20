const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs').promises;

let mainWindow;

app.whenReady().then(() => {
  createWindow();
  setupIPCHandlers();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets/icon.png')
  });

  mainWindow.loadFile('renderer/index.html');

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

function setupIPCHandlers() {
  ipcMain.handle('get-file-list', async () => {
    try {
      const docsPath = path.join(__dirname, 'docs');
      const files = await fs.readdir(docsPath);
      return files.filter(file => file.endsWith('.md'));
    } catch (error) {
      console.error('Error reading docs directory:', error);
      return [];
    }
  });

  ipcMain.handle('read-md-file', async (event, filename) => {
    try {
      const filePath = path.join(__dirname, 'docs', filename);
      return await fs.readFile(filePath, 'utf-8');
    } catch (error) {
      console.error('Error reading file:', error);
      return '';
    }
  });

  ipcMain.handle('get-app-version', () => {
    return app.getVersion();
  });
}