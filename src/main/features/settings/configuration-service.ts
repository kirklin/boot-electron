import type { IEnvironmentService } from "~/main/features/environment/environment-service";
import type { Event } from "~/shared/event";
import type { AppConfiguration } from "~/shared/types/configuration";
import fs from "node:fs/promises";
import path from "node:path";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Emitter } from "~/shared/event";
import { Disposable } from "~/shared/lifecycle";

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

  private readonly configurationFile: string;

  constructor(
    @inject(ServiceIdentifiers.IEnvironmentService) private readonly envService: IEnvironmentService,
  ) {
    super();
    this.configurationFile = path.join(this.envService.userDataPath, "settings.json");
  }

  async getConfiguration(): Promise<AppConfiguration> {
    try {
      await fs.mkdir(this.envService.userDataPath, { recursive: true });
      await fs.access(this.configurationFile);
      const fileContent = await fs.readFile(this.configurationFile, "utf-8");
      return JSON.parse(fileContent) as AppConfiguration;
    } catch {
      await fs.writeFile(this.configurationFile, JSON.stringify(DEFAULT_CONFIGURATION, null, 2));
      return DEFAULT_CONFIGURATION;
    }
  }

  async saveConfiguration(configuration: AppConfiguration): Promise<void> {
    await fs.writeFile(this.configurationFile, JSON.stringify(configuration, null, 2));
    this._onDidChangeConfiguration.fire(configuration);
  }
}
