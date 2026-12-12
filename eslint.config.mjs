import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const config = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "src/lib/playground/prototypes.generated.ts"] },
  // shadcn/ui, vendored as shadcn ships it so `shadcn add --overwrite` stays clean.
  {
    files: ["src/components/playground/ui/**", "src/components/playground/hooks/**"],
    rules: { "@typescript-eslint/no-unused-vars": "off" },
  },
];

export default config;
