import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/connectors/marketo/index.ts", "src/connectors/salesforce/index.ts", "src/connectors/hubspot/index.ts", "src/cli/index.ts"],
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "node22"
});
