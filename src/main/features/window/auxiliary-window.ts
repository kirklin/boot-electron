import type { IAuxiliaryWindow } from "./window";
import path from "node:path";
import { BrowserWindow } from "electron";
import { toDisposable } from "~/shared/lifecycle";
import { BaseWindow } from "./base-window";

export class AuxiliaryWindow extends BaseWindow implements IAuxiliaryWindow {
  readonly parentId: number;
  readonly key?: string;

  constructor(parent: BrowserWindow, key?: string) {
    super();

    this.parentId = parent.id;
    this.key = key;
    this._win = new BrowserWindow({
      width: 580,
      height: 640,
      webPreferences: {
        preload: path.join(__dirname, "/preload.js"),
      },
      parent,
      skipTaskbar: true,
      modal: false,
      frame: false,
      titleBarStyle: "hidden",
    });
    this._lastFocusTime = Date.now();

    this.registerListeners();
    this._register(toDisposable(() => this._win?.destroy()));
  }

  load(route?: string) {
    const url = MAIN_WINDOW_VITE_DEV_SERVER_URL;
    const hash = route ? `#${route}` : "";

    if (url) {
      this._win?.loadURL(`${url}${hash}`);
    } else {
      const filePath = path.join(__dirname, `../../../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`);
      this._win?.loadFile(filePath, { hash });
    }
  }
}
