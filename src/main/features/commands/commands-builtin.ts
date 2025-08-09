import type { IAuxiliaryWindowsMainService } from "~/main/features/windows/auxiliary-windows-main-service";
import type { ILayoutMainService } from "~/main/features/windows/layout-main-service";
import type { IWindowsMainService } from "~/main/features/windows/windows-main-service";
import { app } from "electron";
import { container } from "tsyringe";

import { CommandsRegistry } from "~/main/features/commands/commands-registry";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { BuiltinCommands } from "~/shared/constants/commands";

export function registerBuiltinCommands(): void {
  const windowsMainService = container.resolve<IWindowsMainService>(ServiceIdentifiers.IWindowsMainService);
  const auxiliaryWindowsMainService = container.resolve<IAuxiliaryWindowsMainService>(ServiceIdentifiers.IAuxiliaryWindowsMainService);
  const layoutMainService = container.resolve<ILayoutMainService>(ServiceIdentifiers.ILayoutMainService);

  CommandsRegistry.registerCommand(BuiltinCommands.QUIT, () => app.quit());
  CommandsRegistry.registerCommand(BuiltinCommands.CREATE_NEW_WINDOW, () => {
    windowsMainService.open();
  });
  CommandsRegistry.registerCommand(BuiltinCommands.OPEN_CONFIGURATION_WINDOW, async () => {
    const window = await auxiliaryWindowsMainService.open({
      key: "configuration",
      route: "/configuration",
      focusIfOpened: true,
    });
    if (window) {
      layoutMainService.snapToParent(window.id, "right");
    }
  });

  CommandsRegistry.registerCommand(BuiltinCommands.TOGGLE_DEV_TOOLS, () => {
    const focusedMain = windowsMainService.getFocusedWindow();
    if (focusedMain) {
      focusedMain.openDevTools();
      return;
    }

    const focusedAux = auxiliaryWindowsMainService.getFocusedWindow();
    if (focusedAux) {
      focusedAux.openDevTools();
    }
  });

  CommandsRegistry.registerCommand(BuiltinCommands.RELOAD, () => {
    const focusedMain = windowsMainService.getFocusedWindow();
    if (focusedMain) {
      focusedMain.reload();
      return;
    }

    const focusedAux = auxiliaryWindowsMainService.getFocusedWindow();
    if (focusedAux) {
      focusedAux.reload();
    }
  });
}
