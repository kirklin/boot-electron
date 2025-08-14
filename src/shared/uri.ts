/**
 * Simple URI implementation for file paths
 */
export class URI {
  constructor(
    public readonly scheme: string,
    public readonly path: string,
  ) {}

  static file(path: string): URI {
    return new URI("file", path);
  }

  toString(): string {
    if (this.scheme === "file") {
      return this.path;
    }
    return `${this.scheme}://${this.path}`;
  }

  static parse(value: string): URI {
    if (value.startsWith("file://")) {
      return new URI("file", value.substring(7));
    }
    if (value.includes("://")) {
      const [scheme, path] = value.split("://", 2);
      return new URI(scheme, path);
    }
    return new URI("file", value);
  }

  with(change: { scheme?: string; path?: string }): URI {
    return new URI(
      change.scheme ?? this.scheme,
      change.path ?? this.path,
    );
  }

  get fsPath(): string {
    return this.path;
  }
}
