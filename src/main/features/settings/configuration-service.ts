import type { IStorageService } from "~/main/features/storage/storage-service";
import type { Event } from "~/shared/event";
import type { AppConfiguration } from "~/shared/types/configuration";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Emitter } from "~/shared/event";
import { Disposable } from "~/shared/lifecycle";
import { merge } from "~/shared/utils";

const DEFAULT_CONFIGURATION: AppConfiguration = {
  theme: "system",
};

export interface IConfigurationService {
  readonly onDidChangeConfiguration: Event<AppConfiguration>;
  getConfiguration: () => Promise<AppConfiguration>;
  saveConfiguration: (configuration: AppConfiguration) => Promise<void>;
}

@singleton()
export class ConfigurationService extends Disposable implements IConfigurationService {
  private readonly _onDidChangeConfiguration = this._register(new Emitter<AppConfiguration>());
  readonly onDidChangeConfiguration = this._onDidChangeConfiguration.event;

  constructor(
    @inject(ServiceIdentifiers.IStorageService) private readonly storageService: IStorageService,
  ) {
    super();
  }

  async getConfiguration(): Promise<AppConfiguration> {
    const userConfig = await this.storageService.getItem<Partial<AppConfiguration>>("settings.json", {});
    const finalConfig = { ...DEFAULT_CONFIGURATION };
    merge(finalConfig, userConfig, true);
    return finalConfig;
  }

  async saveConfiguration(configuration: Partial<AppConfiguration>): Promise<void> {
    const userConfig = await this.storageService.getItem<Partial<AppConfiguration>>("settings.json", {});
    merge(userConfig, configuration, true);
    await this.storageService.setItem("settings.json", userConfig);

    const finalConfig = await this.getConfiguration();
    this._onDidChangeConfiguration.fire(finalConfig);
  }
}
