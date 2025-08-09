import * as types from "./types";

export function merge(base: any, add: any, overwrite: boolean): void {
  Object.keys(add).forEach((key) => {
    if (key !== "__proto__") {
      if (key in base) {
        if (types.isObject(base[key]) && types.isObject(add[key])) {
          merge(base[key], add[key], overwrite);
        } else if (overwrite) {
          base[key] = add[key];
        }
      } else {
        base[key] = add[key];
      }
    }
  });
}
