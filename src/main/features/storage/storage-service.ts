import type { IEnvironmentService } from "../../features/environment/environment-service";
import path from "node:path";
import fs from "fs-extra";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Disposable } from "~/shared/lifecycle";

export interface IStorageService {
  readonly _serviceBrand: undefined;
  getItem: <T>(key: string, defaultValue: T) => Promise<T>;
  setItem: <T>(key: string, data: T) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

@singleton()
export class StorageService extends Disposable implements IStorageService {
  readonly _serviceBrand: undefined;
  private readonly storagePath: string;

  constructor(
    @inject(ServiceIdentifiers.IEnvironmentService) private readonly environmentService: IEnvironmentService,
  ) {
    super();
    this.storagePath = this.environmentService.userDataPath;
    console.log("StorageService initialized at:", this.storagePath);
  }

  private getStoragePath(key: string): string {
    // For simplicity, we use the key as the filename.
    // In a real-world app, you might want a more sophisticated way to avoid filename conflicts.
    return path.join(this.storagePath, key);
  }

  async getItem<T>(key: string, defaultValue: T): Promise<T> {
    const filePath = this.getStoragePath(key);
    try {
      if (await fs.pathExists(filePath)) {
        const data = await fs.readJson(filePath);
        return data as T;
      }
    } catch (error) {
      console.error(`Error reading storage file ${filePath}:`, error);
    }
    return defaultValue;
  }

  async setItem<T>(key: string, data: T): Promise<void> {
    const filePath = this.getStoragePath(key);
    try {
      await fs.outputJson(filePath, data, { spaces: 2 });
    } catch (error) {
      console.error(`Error writing storage file ${filePath}:`, error);
    }
  }

  async removeItem(key: string): Promise<void> {
    const filePath = this.getStoragePath(key);
    try {
      if (await fs.pathExists(filePath)) {
        await fs.remove(filePath);
      }
    } catch (error) {
      console.error(`Error removing storage file ${filePath}:`, error);
    }
  }
}
