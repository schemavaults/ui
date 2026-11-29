const js = require("@eslint/js");
const tsParser = require("@typescript-eslint/parser");
const tsPlugin = require("@typescript-eslint/eslint-plugin");
const reactPlugin = require("eslint-plugin-react");
const reactHooksPlugin = require("eslint-plugin-react-hooks");
const jsxA11yPlugin = require("eslint-plugin-jsx-a11y");
const globals = require("globals");

module.exports = [
  // Base recommended configs
  js.configs.recommended,

  // Main config
  {
    files: ["src/**/*.{ts,tsx,js,jsx}"],

    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: {
          jsx: true,
        },
        project: "./tsconfig.json",
      },
      globals: {
        ...globals.browser,
        ...globals.es2021,
        ...globals.node,
      },
    },

    plugins: {
      "@typescript-eslint": tsPlugin,
      react: reactPlugin,
      "react-hooks": reactHooksPlugin,
      "jsx-a11y": jsxA11yPlugin,
    },

    settings: {
      react: {
        version: "detect",
      },
    },

    rules: {
      // TypeScript recommended rules
      ...tsPlugin.configs.recommended.rules,

      // React recommended rules
      ...reactPlugin.configs.recommended.rules,

      // JSX a11y recommended rules
      ...jsxA11yPlugin.configs.recommended.rules,

      // React Hooks rules
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",

      // Custom overrides
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react/jsx-key": [
        "error",
        {
          checkFragmentShorthand: true,
          checkKeyMustBeforeSpread: true,
          warnOnDuplicates: true,
        },
      ],
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-empty-object-type": "off",
      "no-empty-pattern": "off",
    },
  },

  // A2UI import boundary. The `@a2ui/*` packages are optional peer
  // dependencies of the `@schemavaults/ui/a2ui` entry point in src/a2ui/.
  // Nothing else may import them, or anything in src/a2ui/, so apps that never
  // import `@schemavaults/ui/a2ui` don't need them installed, and src/a2ui/
  // can later move to its own package by moving the folder.
  {
    files: ["src/**/*.{ts,tsx,js,jsx}"],
    ignores: ["src/a2ui/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@a2ui/*"],
              message:
                "The @a2ui/* packages are optional peer dependencies: only code in src/a2ui/ may import them.",
            },
            {
              regex: "(^|/)a2ui(/|$)",
              message:
                "src/a2ui/ may import the rest of the package, but nothing outside it may import src/a2ui/.",
            },
          ],
        },
      ],
    },
  },

  // Ignore patterns
  {
    ignores: ["dist/**", "node_modules/**", "*.config.js"],
  },
];
