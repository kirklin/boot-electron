export const ServiceIdentifiers = {
  // Application-level services
  ILifecycleMainService: Symbol.for("ILifecycleMainService"),
  IAuxiliaryWindowsMainService: Symbol.for("IAuxiliaryWindowsMainService"),
  ILayoutMainService: Symbol.for("ILayoutMainService"),

  // Feature services
  IEnvironmentService: Symbol.for("IEnvironmentService"),
  IConfigurationService: Symbol.for("IConfigurationService"),
  IShortcutsService: Symbol.for("IShortcutsService"),
  ICommandService: Symbol.for("ICommandService"),
  IWindowsMainService: Symbol.for("IWindowsMainService"),
  IThemeService: Symbol.for("IThemeService"),
  IStorageService: Symbol.for("IStorageService"),
  IFileService: Symbol.for("IFileService"),
  ICapturerMainService: Symbol.for("ICapturerMainService"),
};
