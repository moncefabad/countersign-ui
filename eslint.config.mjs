import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "public/**", "node_modules/**", "next-env.d.ts", "playwright-report/**", "test-results/**", "coverage/**", "design/agent-test/**", "test-results*/**", "playwright-report*/**", "e2e-report/**"] },
];

export default config;
