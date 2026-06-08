import type { ConflictContext, ConflictPolicy, ConnectorRecord, CustomResolver } from "../types.js";

export interface ConflictResolverOptions<T extends ConnectorRecord = ConnectorRecord> {
  policy: ConflictPolicy;
  customResolver?: CustomResolver<T>;
}

export class ConflictResolver<T extends ConnectorRecord = ConnectorRecord> {
  constructor(private readonly options: ConflictResolverOptions<T>) {}

  async resolve(context: ConflictContext<T>): Promise<T> {
    switch (this.options.policy) {
      case "latestWins":
        return latest(context.source, context.target);
      case "salesforceMaster":
        return context.sourceSystem === "salesforce" ? context.source : context.target;
      case "marketoMaster":
        return context.sourceSystem === "marketo" ? context.source : context.target;
      case "customResolver":
        if (!this.options.customResolver) {
          throw new Error("customResolver policy requires a customResolver function.");
        }
        return this.options.customResolver(context);
    }
  }
}

function latest<T extends ConnectorRecord>(source: T, target: T): T {
  const sourceTime = source.updatedAt ? new Date(source.updatedAt).getTime() : 0;
  const targetTime = target.updatedAt ? new Date(target.updatedAt).getTime() : 0;
  return sourceTime >= targetTime ? source : target;
}
