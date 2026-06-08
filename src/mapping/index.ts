import type { FieldMapping, JsonRecord } from "../types.js";

export interface MappingOptions {
  includeUnmapped?: boolean;
}

export class MappingEngine {
  constructor(private readonly mapping: FieldMapping, private readonly options: MappingOptions = {}) {}

  map<T extends JsonRecord>(source: JsonRecord): T {
    const output: JsonRecord = this.options.includeUnmapped ? { ...source } : {};

    for (const [sourceField, targetField] of Object.entries(this.mapping)) {
      if (sourceField in source) {
        const value = source[sourceField];
        if (value !== undefined) {
          output[targetField] = value;
        }
      }
    }

    return output as T;
  }

  mapMany<T extends JsonRecord>(records: JsonRecord[]): T[] {
    return records.map((record) => this.map<T>(record));
  }
}
