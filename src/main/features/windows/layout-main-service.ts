import type { IAuxiliaryWindowsMainService } from "./auxiliary-windows-main-service";
import type { IWindowsMainService } from "./windows-main-service";
import { inject, singleton } from "tsyringe";
import { Disposable } from "~/shared/lifecycle";
import { ServiceIdentifiers } from "../../core/service-identifiers";

export type WindowSnapPosition = "right" | "left" | "top" | "bottom";

export interface ILayoutMainService {
  readonly _serviceBrand: undefined;

  snapToParent: (windowId: number, position: WindowSnapPosition) => void;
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
}
