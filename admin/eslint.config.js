import hooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import ts from "typescript-eslint";

export default defineConfig(
  globalIgnores(["dist", "dist-sample", "test-results", "playwright-report"]),
  ts.configs.recommended,
  hooks.configs.flat.recommended,
);
