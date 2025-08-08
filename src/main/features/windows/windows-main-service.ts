import type { IApplicationWindow } from "../window/window";
import { singleton } from "tsyringe";
import { Disposable, DisposableMap } from "~/shared/lifecycle";
import { ApplicationWindow } from "../window/application-window";

export interface IOpenWindowOptions {
  route?: string;
  openDevTools?: boolean;
}

export interface IWindowsMainService {
  readonly _serviceBrand: undefined;
  open: (options?: IOpenWindowOptions) => Promise<IApplicationWindow>;
  getWindow: (windowId: number) => IApplicationWindow | undefined;
}

@singleton()
export class WindowsMainService extends Disposable implements IWindowsMainService {
  declare readonly _serviceBrand: undefined;

  private readonly windows = this._register(new DisposableMap<number, IApplicationWindow>());

  constructor() {
    super();
  }

  async open(options?: IOpenWindowOptions): Promise<IApplicationWindow> {
    const newWindow = new ApplicationWindow();
    this.windows.set(newWindow.id, newWindow);

    newWindow.onDidClose(() => {
      this.windows.deleteAndDispose(newWindow.id);
    });

    newWindow.load(options?.route);
    newWindow.focus();
    if (options?.openDevTools) {
      newWindow.openDevTools();
    }

    return newWindow;
  }

  getWindow(windowId: number): IApplicationWindow | undefined {
    return this.windows.get(windowId);
  }
}
