import type { Rectangle } from "electron";
import type { IAuxiliaryWindowsMainService } from "./auxiliary-windows-main-service";
import type { IWindowsMainService } from "./windows-main-service";
import { inject, singleton } from "tsyringe";
import { Disposable } from "~/shared/lifecycle";
import { ServiceIdentifiers } from "../../service-identifiers";

export type WindowSnapPosition = "right" | "left" | "top" | "bottom";

export interface ILayoutMainService {
  readonly _serviceBrand: undefined;

  snapToParent: (windowId: number, position: WindowSnapPosition) => void;
  moveWindow: (windowId: number, dx: number, dy: number) => void;
  setWindowPosition: (windowId: number, x: number, y: number) => void;
  setWindowBounds: (windowId: number, bounds: Partial<Rectangle>) => void;
}

@singleton()
export class LayoutMainService extends Disposable implements ILayoutMainService {
  declare readonly _serviceBrand: undefined;

  constructor(
    @inject(ServiceIdentifiers.IWindowsMainService) private readonly windowsMainService: IWindowsMainService,
    @inject(ServiceIdentifiers.IAuxiliaryWindowsMainService) private readonly auxiliaryWindowsMainService: IAuxiliaryWindowsMainService,
  ) {
    super();
  }

  snapToParent(windowId: number, position: WindowSnapPosition, offset = 0): void {
    const window
      = this.windowsMainService.getWindow(windowId) ?? this.auxiliaryWindowsMainService.getWindow(windowId);

    if (!window || !window.win) {
      return;
    }

    const parent = window.win.getParentWindow();
    if (!parent) {
      return;
    }

    const parentBounds = parent.getBounds();
    const windowBounds = window.getBounds();

    let x = parentBounds.x;
    let y = parentBounds.y;

    switch (position) {
      case "right":
        x = parentBounds.x + parentBounds.width + offset;
        break;
      case "left":
        x = parentBounds.x - windowBounds.width - offset;
        break;
      case "top":
        y = parentBounds.y - windowBounds.height - offset;
        break;
      case "bottom":
        y = parentBounds.y + parentBounds.height + offset;
        break;
    }

    window.win.setBounds({
      x,
      y,
      width: windowBounds.width,
      height: windowBounds.height,
    });
  }

  moveWindow(windowId: number, dx: number, dy: number): void {
    const window
      = this.windowsMainService.getWindow(windowId) ?? this.auxiliaryWindowsMainService.getWindow(windowId);

    if (!window || !window.win) {
      return;
    }

    const [currentX, currentY] = window.win.getPosition();
    window.win.setPosition(currentX + dx, currentY + dy);
  }

  setWindowPosition(windowId: number, x: number, y: number): void {
    const window
      = this.windowsMainService.getWindow(windowId) ?? this.auxiliaryWindowsMainService.getWindow(windowId);

    if (!window || !window.win) {
      return;
    }

    window.win.setPosition(x, y);
  }

  setWindowBounds(windowId: number, bounds: Partial<Rectangle>): void {
    const window
      = this.windowsMainService.getWindow(windowId) ?? this.auxiliaryWindowsMainService.getWindow(windowId);

    if (!window || !window.win) {
      return;
    }

    window.win.setBounds(bounds);
  }
}
