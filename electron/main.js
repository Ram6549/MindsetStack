import { app, BrowserWindow, shell, Menu, Tray, nativeImage, Notification, ipcMain } from "electron";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
import { isWebLink } from "./security.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

const isDev = !app.isPackaged;
const appURL = isDev ? 'http://127.0.0.1:5173/' : pathToFileURL(join(__dirname, '../dist/index.html')).href;
let tray = null;
let quitting = false;
const notifications = new Set();

function showWindow() {
  const win = BrowserWindow.getAllWindows()[0];
  if (win) {
    if (win.isMinimized()) win.restore();
    win.show(); win.focus();
  } else createWindow();
}

function createWindow() {
  const win = new BrowserWindow({
    width:  1280,
    height: 820,
    minWidth:  900,
    minHeight: 600,
    icon: join(__dirname, "../build/icon.png"),
    title: "MindsetStack",
    backgroundColor: "#0A0A0F",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: join(__dirname, 'preload.cjs'),
      backgroundThrottling: false,
    },
  });

  // Remove the default File/Edit/View menu bar
  win.setMenuBarVisibility(false);

  // Native reminders use the narrow preload bridge; web permissions stay denied.
  win.webContents.on("will-navigate", event => event.preventDefault());
  win.webContents.on("will-redirect", event => event.preventDefault());
  win.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  win.webContents.session.setPermissionCheckHandler(() => false);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isWebLink(url)) shell.openExternal(url).catch(() => {
      console.error("Unable to open external link.");
    });
    return { action: "deny" };
  });

  if (isDev) {
    // In dev, load the Vite dev server
    win.loadURL(appURL).catch(() => console.error("Unable to load the development server."));
    win.webContents.openDevTools();
  } else {
    // In production, load the built index.html
    win.loadFile(join(__dirname, "../dist/index.html")).catch(() => console.error("Unable to load the application."));
  }

  win.on('close', event => {
    if (!quitting && tray) { event.preventDefault(); win.hide(); }
  });

}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
app.on('second-instance', showWindow);
app.whenReady().then(() => {
  app.setAppUserModelId('com.mindsetstack.app');
  ipcMain.handle('calendar:notify', (event, message) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || event.senderFrame !== win.webContents.mainFrame || event.senderFrame.url.split('#')[0] !== appURL) return false;
    if (!message || typeof message.title !== 'string' || !message.title.trim() || message.title.length > 120 || typeof message.body !== 'string' || message.body.length > 2400 || !Notification.isSupported()) return false;
    return new Promise(resolve => {
      const reminder = new Notification({ title: message.title, body: message.body, icon: join(__dirname, '../build/icon.png') });
      notifications.add(reminder);
      const timeout = setTimeout(() => resolve(false), 5000);
      reminder.once('show', () => { clearTimeout(timeout); resolve(true); });
      reminder.once('failed', () => { clearTimeout(timeout); notifications.delete(reminder); resolve(false); });
      reminder.once('click', showWindow);
      reminder.once('close', () => notifications.delete(reminder));
      // Retain the object for click handling without accumulating it indefinitely.
      setTimeout(() => notifications.delete(reminder), 24 * 60 * 60 * 1000).unref();
      reminder.show();
    });
  });
  // Completely disable the global application menu
  Menu.setApplicationMenu(null);
  createWindow();
  try {
    tray = new Tray(nativeImage.createFromPath(join(__dirname, '../build/icon.png')).resize({ width: 16, height: 16 }));
    tray.setToolTip('MindsetStack — calendar reminders are running');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open MindsetStack', click: showWindow },
      { type: 'separator' },
      { label: 'Quit MindsetStack', click: () => app.quit() },
    ]));
    tray.on('double-click', showWindow);
  } catch { console.error('System tray unavailable; keep the app window open for reminders.'); }
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
}

app.on('before-quit', () => { quitting = true; });

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
