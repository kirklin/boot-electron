import type { IEnvironmentService } from "../../features/environment/environment-service";
import type { IFileService } from "../file/file-service";
import type { Event } from "~/shared/event";
import type { URI } from "~/shared/uri";
import path from "node:path";
import { inject, singleton } from "tsyringe";
import { ServiceIdentifiers } from "~/main/service-identifiers";
import { Emitter } from "~/shared/event";
import { Disposable } from "~/shared/lifecycle";
import { URI as URIClass } from "~/shared/uri";

export enum StorageScope {
  /**
   * Global application storage
   */
  APPLICATION = -1,

  /**
   * User profile storage
   */
  PROFILE = 0,
}

export enum StorageTarget {
  /**
   * User-specific data (sync across machines)
   */
  USER,

  /**
   * Machine-specific data
   */
  MACHINE,
}

export type StorageValue = string | boolean | number | undefined | null | object;

export interface IStorageEntry {
  readonly key: string;
  readonly value: StorageValue;
  readonly scope: StorageScope;
  readonly target: StorageTarget;
}

export interface IStorageValueChangeEvent {
  readonly scope: StorageScope;
  readonly key: string;
  readonly target: StorageTarget | undefined;
  readonly external?: boolean;
}

export interface IStorageService {
  readonly _serviceBrand: undefined;

  /**
   * @en Event emitted when storage values change
   * @zh 存储值变更时触发的事件
   */
  readonly onDidChangeValue: Event<IStorageValueChangeEvent>;

  /**
   * @en Get a value from storage
   * @zh 从存储中获取值
   */
  get: ((key: string, scope: StorageScope, fallbackValue: string) => string) & ((key: string, scope: StorageScope, fallbackValue?: string) => string | undefined);

  /**
   * @en Get a boolean value from storage
   * @zh 从存储中获取布尔值
   */
  getBoolean: ((key: string, scope: StorageScope, fallbackValue: boolean) => boolean) & ((key: string, scope: StorageScope, fallbackValue?: boolean) => boolean | undefined);

  /**
   * @en Get a number value from storage
   * @zh 从存储中获取数字值
   */
  getNumber: ((key: string, scope: StorageScope, fallbackValue: number) => number) & ((key: string, scope: StorageScope, fallbackValue?: number) => number | undefined);

  /**
   * @en Get an object value from storage
   * @zh 从存储中获取对象值
   */
  getObject: (<T extends object>(key: string, scope: StorageScope, fallbackValue: T) => T) & (<T extends object>(key: string, scope: StorageScope, fallbackValue?: T) => T | undefined);

  /**
   * @en Store a value in storage
   * @zh 在存储中保存值
   */
  store: (key: string, value: StorageValue, scope: StorageScope, target: StorageTarget) => void;

  /**
   * Store multiple values in a bulk operation
   */
  storeAll: (entries: IStorageEntry[], external?: boolean) => void;

  /**
   * Remove a key from storage
   */
  remove: (key: string, scope: StorageScope) => void;

  /**
   * Get all keys for a given scope and target
   */
  keys: (scope: StorageScope, target: StorageTarget) => string[];

  /**
   * @en Initialize the storage service
   * @zh 初始化存储服务
   */
  initialize: () => Promise<void>;

  /**
   * @en Flush pending changes to disk
   * @zh 刷新待处理的更改到磁盘
   */
  flush: () => Promise<void>;

  // Legacy methods for backward compatibility
  getItem: <T>(key: string, defaultValue: T) => Promise<T>;
  setItem: <T extends StorageValue>(key: string, data: T) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

@singleton()
export class StorageService extends Disposable implements IStorageService {
  readonly _serviceBrand: undefined;

  private readonly _onDidChangeValue = this._register(new Emitter<IStorageValueChangeEvent>());
  readonly onDidChangeValue = this._onDidChangeValue.event;

  private readonly storageMap = new Map<string, Map<string, StorageValue>>();
  private readonly targetMap = new Map<string, Map<string, StorageTarget>>();
  private initialized = false;

  constructor(
    @inject(ServiceIdentifiers.IEnvironmentService)
    private readonly environmentService: IEnvironmentService,
    @inject(ServiceIdentifiers.IFileService)
    private readonly fileService: IFileService,
  ) {
    super();
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    // Load storage data for each scope
    await Promise.all([
      this.loadScopeData(StorageScope.APPLICATION),
      this.loadScopeData(StorageScope.PROFILE),
    ]);

    this.initialized = true;
  }

  private getScopeKey(scope: StorageScope): string {
    switch (scope) {
      case StorageScope.APPLICATION:
        return "application";
      case StorageScope.PROFILE:
        return "profile";
      default:
        return "unknown";
    }
  }

  private getStorageURI(scope: StorageScope): URI {
    const scopeKey = this.getScopeKey(scope);
    const storagePath = path.join(this.environmentService.userDataPath, "storage", `${scopeKey}.json`);
    return URIClass.file(storagePath);
  }

  private getTargetURI(scope: StorageScope): URI {
    const scopeKey = this.getScopeKey(scope);
    const targetPath = path.join(this.environmentService.userDataPath, "storage", `${scopeKey}-targets.json`);
    return URIClass.file(targetPath);
  }

  private async loadScopeData(scope: StorageScope): Promise<void> {
    const scopeKey = this.getScopeKey(scope);
    const storageURI = this.getStorageURI(scope);
    const targetURI = this.getTargetURI(scope);

    // Initialize maps
    this.storageMap.set(scopeKey, new Map());
    this.targetMap.set(scopeKey, new Map());

    try {
      // Load storage data
      if (await this.fileService.exists(storageURI)) {
        const content = await this.fileService.readFileAsString(storageURI);
        const data = JSON.parse(content);
        this.storageMap.set(scopeKey, new Map(Object.entries(data)));
      }

      // Load target data
      if (await this.fileService.exists(targetURI)) {
        const content = await this.fileService.readFileAsString(targetURI);
        const data = JSON.parse(content);
        this.targetMap.set(scopeKey, new Map(Object.entries(data).map(([k, v]) => [k, v as StorageTarget])));
      }
    } catch (error) {
      console.warn(`Failed to load storage data for scope ${scopeKey}:`, error);
    }
  }

  private async saveScopeData(scope: StorageScope): Promise<void> {
    const scopeKey = this.getScopeKey(scope);
    const storageURI = this.getStorageURI(scope);
    const targetURI = this.getTargetURI(scope);

    const storageData = this.storageMap.get(scopeKey);
    const targetData = this.targetMap.get(scopeKey);

    if (storageData) {
      const data = Object.fromEntries(storageData.entries());
      await this.fileService.writeFile(storageURI, JSON.stringify(data, null, 2));
    }

    if (targetData) {
      const data = Object.fromEntries(targetData.entries());
      await this.fileService.writeFile(targetURI, JSON.stringify(data, null, 2));
    }
  }

  get(key: string, scope: StorageScope, fallbackValue: string): string;
  get(key: string, scope: StorageScope, fallbackValue?: string): string | undefined;
  get(key: string, scope: StorageScope, fallbackValue?: string): string | undefined {
    const scopeKey = this.getScopeKey(scope);
    const value = this.storageMap.get(scopeKey)?.get(key);
    return value !== undefined ? String(value) : fallbackValue;
  }

  getBoolean(key: string, scope: StorageScope, fallbackValue: boolean): boolean;
  getBoolean(key: string, scope: StorageScope, fallbackValue?: boolean): boolean | undefined;
  getBoolean(key: string, scope: StorageScope, fallbackValue?: boolean): boolean | undefined {
    const value = this.get(key, scope);
    if (value === undefined) {
      return fallbackValue;
    }
    return value === "true";
  }

  getNumber(key: string, scope: StorageScope, fallbackValue: number): number;
  getNumber(key: string, scope: StorageScope, fallbackValue?: number): number | undefined;
  getNumber(key: string, scope: StorageScope, fallbackValue?: number): number | undefined {
    const value = this.get(key, scope);
    if (value === undefined) {
      return fallbackValue;
    }
    const num = Number.parseInt(value, 10);
    return Number.isNaN(num) ? fallbackValue : num;
  }

  getObject<T extends object>(key: string, scope: StorageScope, fallbackValue: T): T;
  getObject<T extends object>(key: string, scope: StorageScope, fallbackValue?: T): T | undefined;
  getObject<T extends object>(key: string, scope: StorageScope, fallbackValue?: T): T | undefined {
    const scopeKey = this.getScopeKey(scope);
    const value = this.storageMap.get(scopeKey)?.get(key);
    if (value === undefined) {
      return fallbackValue;
    }
    try {
      return typeof value === "string" ? JSON.parse(value) : value as T;
    } catch {
      return fallbackValue;
    }
  }

  store(key: string, value: StorageValue, scope: StorageScope, target: StorageTarget): void {
    const scopeKey = this.getScopeKey(scope);

    // Initialize if needed
    if (!this.storageMap.has(scopeKey)) {
      this.storageMap.set(scopeKey, new Map());
      this.targetMap.set(scopeKey, new Map());
    }

    const storageData = this.storageMap.get(scopeKey)!;
    const targetData = this.targetMap.get(scopeKey)!;

    if (value === undefined || value === null) {
      storageData.delete(key);
      targetData.delete(key);
    } else {
      const serializedValue = typeof value === "object" ? JSON.stringify(value) : String(value);
      storageData.set(key, serializedValue);
      targetData.set(key, target);
    }

    // Emit change event
    this._onDidChangeValue.fire({
      scope,
      key,
      target,
      external: false,
    });

    // Save to disk asynchronously
    this.saveScopeData(scope).catch((error) => {
      console.error(`Failed to save storage data for scope ${scopeKey}:`, error);
    });
  }

  storeAll(entries: IStorageEntry[], _external = false): void {
    // Batch store operations
    for (const entry of entries) {
      this.store(entry.key, entry.value, entry.scope, entry.target);
    }
  }

  remove(key: string, scope: StorageScope): void {
    this.store(key, undefined, scope, StorageTarget.USER);
  }

  keys(scope: StorageScope, target: StorageTarget): string[] {
    const scopeKey = this.getScopeKey(scope);
    const targetData = this.targetMap.get(scopeKey);
    if (!targetData) {
      return [];
    }

    const result: string[] = [];
    for (const [key, keyTarget] of targetData.entries()) {
      if (keyTarget === target) {
        result.push(key);
      }
    }
    return result;
  }

  async flush(): Promise<void> {
    await Promise.all([
      this.saveScopeData(StorageScope.APPLICATION),
      this.saveScopeData(StorageScope.PROFILE),
    ]);
  }

  // Legacy methods for backward compatibility
  async getItem<T>(key: string, defaultValue: T): Promise<T> {
    // Handle different types appropriately
    if (typeof defaultValue === "object" && defaultValue !== null) {
      const value = this.getObject(key, StorageScope.APPLICATION, defaultValue as object);
      return value as T;
    } else if (typeof defaultValue === "boolean") {
      const value = this.getBoolean(key, StorageScope.APPLICATION, defaultValue);
      return value as T;
    } else if (typeof defaultValue === "number") {
      const value = this.getNumber(key, StorageScope.APPLICATION, defaultValue);
      return value as T;
    } else {
      const value = this.get(key, StorageScope.APPLICATION, String(defaultValue));
      return value as T;
    }
  }

  async setItem<T extends StorageValue>(key: string, data: T): Promise<void> {
    this.store(key, data, StorageScope.APPLICATION, StorageTarget.USER);
  }

  async removeItem(key: string): Promise<void> {
    this.remove(key, StorageScope.APPLICATION);
  }
}
