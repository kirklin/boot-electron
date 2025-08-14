import type { IFileService } from "~/main/features/file/file-service";
import type { IStorageService } from "~/main/features/storage/storage-service";
import type { Event } from "~/shared/event";
import type { AppConfiguration } from "~/shared/types/configuration";
import type { URI } from "~/shared/uri";
import path from "node:path";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Emitter } from "~/shared/event";
import { Disposable } from "~/shared/lifecycle";
import { URI as URIClass } from "~/shared/uri";
import { merge } from "~/shared/utils";

const DEFAULT_CONFIGURATION: AppConfiguration = {
  theme: "system",
};

export enum ConfigurationTarget {
  /**
   * Default settings (read-only)
   */
  DEFAULT = 1,

  /**
   * Global application settings
   */
  APPLICATION,

  /**
   * User-specific settings
   */
  USER,

  /**
   * User local settings (machine-specific)
   */
  USER_LOCAL,
}

export interface IConfigurationOverrides {
  overrideIdentifier?: string | null;
  resource?: URI | null;
}

export interface IConfigurationChangeEvent {
  readonly source: ConfigurationTarget;
  readonly affectedKeys: ReadonlySet<string>;

  affectsConfiguration: (configuration: string, overrides?: IConfigurationOverrides) => boolean;
}

export interface IConfigurationValue<T> {
  readonly defaultValue?: T;
  readonly applicationValue?: T;
  readonly userValue?: T;
  readonly userLocalValue?: T;
  readonly value?: T;
}

export interface IConfigurationService {
  readonly _serviceBrand: undefined;

  /**
   * @en Event fired when configuration changes
   * @zh 配置变更时触发的事件
   */
  readonly onDidChangeConfiguration: Event<IConfigurationChangeEvent>;

  /**
   * @en Initialize the configuration service
   * @zh 初始化配置服务
   */
  initialize: () => Promise<void>;

  /**
   * @en Get configuration value
   * @zh 获取配置值
   */
  getValue: (<T>() => T) & (<T>(section: string) => T) & (<T>(section: string, overrides?: IConfigurationOverrides) => T);

  /**
   * @en Update configuration value
   * @zh 更新配置值
   */
  updateValue: ((key: string, value: any) => Promise<void>) & ((key: string, value: any, target: ConfigurationTarget) => Promise<void>) & ((key: string, value: any, overrides: IConfigurationOverrides, target: ConfigurationTarget) => Promise<void>);

  /**
   * @en Inspect configuration value across all targets
   * @zh 检查所有目标中的配置值
   */
  inspect: <T>(key: string, overrides?: IConfigurationOverrides) => IConfigurationValue<T>;

  /**
   * Get all configuration keys
   */
  keys: () => { default: string[]; user: string[]; userLocal: string[] };

  // Legacy methods for backward compatibility
  getConfiguration: () => Promise<AppConfiguration>;
  saveConfiguration: (configuration: Partial<AppConfiguration>) => Promise<void>;
}

@singleton()
export class ConfigurationService extends Disposable implements IConfigurationService {
  readonly _serviceBrand: undefined;

  private readonly _onDidChangeConfiguration = this._register(new Emitter<IConfigurationChangeEvent>());
  readonly onDidChangeConfiguration = this._onDidChangeConfiguration.event;

  private initialized = false;
  private readonly configurations = new Map<ConfigurationTarget, any>();

  constructor(
    @inject(ServiceIdentifiers.IStorageService)
    private readonly storageService: IStorageService,
    @inject(ServiceIdentifiers.IFileService)
    private readonly fileService: IFileService,
  ) {
    super();
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    // Load configurations from different targets
    await this.loadConfigurations();

    this.initialized = true;
  }

  private async loadConfigurations(): Promise<void> {
    // Set default configuration
    this.configurations.set(ConfigurationTarget.DEFAULT, DEFAULT_CONFIGURATION);

    try {
      // Load user configuration from settings.json
      const userConfigURI = this.getUserConfigurationURI();
      if (await this.fileService.exists(userConfigURI)) {
        const content = await this.fileService.readFileAsString(userConfigURI);
        const userConfig = JSON.parse(content);
        this.configurations.set(ConfigurationTarget.USER, userConfig);
      } else {
        this.configurations.set(ConfigurationTarget.USER, {});
      }

      // Load user local configuration (machine-specific)
      const userLocalConfigURI = this.getUserLocalConfigurationURI();
      if (await this.fileService.exists(userLocalConfigURI)) {
        const content = await this.fileService.readFileAsString(userLocalConfigURI);
        const userLocalConfig = JSON.parse(content);
        this.configurations.set(ConfigurationTarget.USER_LOCAL, userLocalConfig);
      } else {
        this.configurations.set(ConfigurationTarget.USER_LOCAL, {});
      }

      // Load application configuration (if exists)
      this.configurations.set(ConfigurationTarget.APPLICATION, {});
    } catch (error) {
      console.warn("Failed to load configurations:", error);
      // Set empty configurations as fallback
      this.configurations.set(ConfigurationTarget.APPLICATION, {});
      this.configurations.set(ConfigurationTarget.USER, {});
      this.configurations.set(ConfigurationTarget.USER_LOCAL, {});
    }
  }

  private getUserConfigurationURI(): URI {
    // Use a simple path for user configuration
    const settingsPath = path.join(process.env.HOME || process.env.USERPROFILE || "", ".boot-electron", "settings.json");
    return URIClass.file(settingsPath);
  }

  private getUserLocalConfigurationURI(): URI {
    const settingsPath = path.join(process.env.HOME || process.env.USERPROFILE || "", ".boot-electron", "settings-local.json");
    return URIClass.file(settingsPath);
  }

  getValue<T>(): T;
  getValue<T>(section: string): T;
  getValue<T>(section: string, overrides?: IConfigurationOverrides): T;
  getValue<T>(section?: string, _overrides?: IConfigurationOverrides): T {
    const mergedConfig = this.getMergedConfiguration();

    if (!section) {
      return mergedConfig as T;
    }

    // Navigate to the section using dot notation
    const keys = section.split(".");
    let result = mergedConfig;
    for (const key of keys) {
      if (result && typeof result === "object" && key in result) {
        result = (result as any)[key];
      } else {
        return undefined as T;
      }
    }

    return result as T;
  }

  private getMergedConfiguration(): any {
    // Merge configurations in priority order: default < application < user < user-local
    const result = {};

    merge(result, this.configurations.get(ConfigurationTarget.DEFAULT) || {}, true);
    merge(result, this.configurations.get(ConfigurationTarget.APPLICATION) || {}, true);
    merge(result, this.configurations.get(ConfigurationTarget.USER) || {}, true);
    merge(result, this.configurations.get(ConfigurationTarget.USER_LOCAL) || {}, true);

    return result;
  }

  async updateValue(key: string, value: any): Promise<void>;
  async updateValue(key: string, value: any, target: ConfigurationTarget): Promise<void>;
  async updateValue(key: string, value: any, overrides: IConfigurationOverrides, target: ConfigurationTarget): Promise<void>;
  async updateValue(key: string, value: any, arg3?: any, arg4?: any): Promise<void> {
    const target: ConfigurationTarget = typeof arg3 === "number" ? arg3 : arg4 || ConfigurationTarget.USER;

    if (target === ConfigurationTarget.DEFAULT) {
      throw new Error("Cannot update default configuration");
    }

    // Get current configuration for the target
    const currentConfig = this.configurations.get(target) || {};

    // Set the value using dot notation
    this.setValueByPath(currentConfig, key, value);

    // Update the configuration
    this.configurations.set(target, currentConfig);

    // Save to disk
    await this.saveConfigurationTarget(target, currentConfig);

    // Fire change event
    this._onDidChangeConfiguration.fire({
      source: target,
      affectedKeys: new Set([key]),
      affectsConfiguration: (configuration: string) => configuration === key || key.startsWith(`${configuration}.`),
    });
  }

  private setValueByPath(obj: any, path: string, value: any): void {
    const keys = path.split(".");
    let current = obj;

    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (!(key in current) || typeof current[key] !== "object") {
        current[key] = {};
      }
      current = current[key];
    }

    const lastKey = keys[keys.length - 1];
    if (value === undefined) {
      delete current[lastKey];
    } else {
      current[lastKey] = value;
    }
  }

  private async saveConfigurationTarget(target: ConfigurationTarget, config: any): Promise<void> {
    let uri: URI;

    switch (target) {
      case ConfigurationTarget.USER:
        uri = this.getUserConfigurationURI();
        break;
      case ConfigurationTarget.USER_LOCAL:
        uri = this.getUserLocalConfigurationURI();
        break;
      default:
        // For now, we only support saving user and user-local configurations
        return;
    }

    const content = JSON.stringify(config, null, 2);
    await this.fileService.writeFile(uri, content);
  }

  inspect<T>(key: string, _overrides?: IConfigurationOverrides): IConfigurationValue<T> {
    const defaultValue = this.getValueFromTarget<T>(ConfigurationTarget.DEFAULT, key);
    const applicationValue = this.getValueFromTarget<T>(ConfigurationTarget.APPLICATION, key);
    const userValue = this.getValueFromTarget<T>(ConfigurationTarget.USER, key);
    const userLocalValue = this.getValueFromTarget<T>(ConfigurationTarget.USER_LOCAL, key);

    // Determine the effective value (last non-undefined wins)
    let value = defaultValue;
    if (applicationValue !== undefined) {
      value = applicationValue;
    }
    if (userValue !== undefined) {
      value = userValue;
    }
    if (userLocalValue !== undefined) {
      value = userLocalValue;
    }

    return {
      defaultValue,
      applicationValue,
      userValue,
      userLocalValue,
      value,
    };
  }

  private getValueFromTarget<T>(target: ConfigurationTarget, key: string): T | undefined {
    const config = this.configurations.get(target);
    if (!config) {
      return undefined;
    }

    const keys = key.split(".");
    let result = config;
    for (const k of keys) {
      if (result && typeof result === "object" && k in result) {
        result = result[k];
      } else {
        return undefined;
      }
    }

    return result as T;
  }

  keys(): { default: string[]; user: string[]; userLocal: string[] } {
    return {
      default: this.getKeysFromTarget(ConfigurationTarget.DEFAULT),
      user: this.getKeysFromTarget(ConfigurationTarget.USER),
      userLocal: this.getKeysFromTarget(ConfigurationTarget.USER_LOCAL),
    };
  }

  private getKeysFromTarget(target: ConfigurationTarget): string[] {
    const config = this.configurations.get(target);
    if (!config) {
      return [];
    }

    const keys: string[] = [];
    this.collectKeys(config, "", keys);
    return keys;
  }

  private collectKeys(obj: any, prefix: string, keys: string[]): void {
    for (const key in obj) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      keys.push(fullKey);

      if (obj[key] && typeof obj[key] === "object" && !Array.isArray(obj[key])) {
        this.collectKeys(obj[key], fullKey, keys);
      }
    }
  }

  // Legacy methods for backward compatibility
  async getConfiguration(): Promise<AppConfiguration> {
    if (!this.initialized) {
      await this.initialize();
    }
    return this.getValue<AppConfiguration>();
  }

  async saveConfiguration(configuration: Partial<AppConfiguration>): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Update each property in the configuration
    for (const [key, value] of Object.entries(configuration)) {
      await this.updateValue(key, value, ConfigurationTarget.USER);
    }
  }
}
