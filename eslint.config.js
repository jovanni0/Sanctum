// Sanctum/eslint.config.js
import js from "@eslint/js"
import stylistic from "@stylistic/eslint-plugin"
import svelte from "eslint-plugin-svelte"
import { defineConfig } from "eslint/config"
import globals from "globals"
import ts from "typescript-eslint"



export default defineConfig(
    // ---- what is never linted ----------------------------------------------
    {
        ignores: [
            "**/node_modules/",
            "**/.svelte-kit/",
            "**/build/",
            "**/dist/",
            "client/android/",
            "client/ios/",
            "server/",
        ],
    },


    // ---- base rule sets ----------------------------------------------------
    js.configs.recommended,
    ts.configs.strictTypeChecked,
    ts.configs.stylisticTypeChecked,
    svelte.configs.recommended,


    // ---- how files are parsed ----------------------------------------------
    {
        languageOptions: {
            globals: { ...globals.browser, ...globals.node },
            parserOptions: {
                // each file is type-checked with the nearest tsconfig.json
                projectService:      true,
                tsconfigRootDir:     import.meta.dirname,
                extraFileExtensions: [".svelte"],
            },
        },
    },
    {
        // the <script lang="ts"> part of Svelte files is parsed as TypeScript
        files: ["**/*.svelte", "**/*.svelte.ts"],
        languageOptions: {
            parserOptions: { parser: ts.parser },
        },
    },


    // ---- your rules --------------------------------------------------------
    {
        plugins: { "@stylistic": stylistic },

        rules: {
            // every class member states public / private / protected
            "@typescript-eslint/explicit-member-accessibility": ["error", { accessibility: "explicit" }],

            // named functions declare their return type; inline callbacks may infer it
            "@typescript-eslint/explicit-function-return-type": ["error", {
                allowExpressions:              true,
                allowTypedFunctionExpressions: true,
            }],

            // a switch over a union must handle every member
            "@typescript-eslint/switch-exhaustiveness-check": ["error", {
                considerDefaultExhaustiveForUnions: false,
            }],

            // no truthiness checks: write `!== null`, `.length > 0`, `.isSome()` explicitly
            "@typescript-eslint/strict-boolean-expressions": ["error", {
                allowString:        false,
                allowNumber:        false,
                allowNullableObject: false,
            }],

            // un-awaited promises and promises passed where void is expected
            "@typescript-eslint/no-floating-promises": "error",
            "@typescript-eslint/no-misused-promises":  "error",

            // private fields that are never reassigned must be readonly
            "@typescript-eslint/prefer-readonly": "error",

            // unused code is a warning, not an error, so it doesn't block you mid-edit;
            // a leading underscore marks something as intentionally unused
            "@typescript-eslint/no-unused-vars": ["warn", {
                argsIgnorePattern:         "^_",
                varsIgnorePattern:         "^_",
                caughtErrorsIgnorePattern: "^_",
            }],

            // you use namespaces to group sealed-hierarchy states
            "@typescript-eslint/no-namespace": "off",

            "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],

            // ---- naming ----
            // the most specific matching entry wins (types/modifiers beat plain selectors)
            "@typescript-eslint/naming-convention": ["error",
                // default: snake_case
                { selector: "default", format: ["snake_case"], leadingUnderscore: "allow" },

                // constants may be UPPER_CASE
                { selector: "variable", modifiers: ["const"], format: ["snake_case", "UPPER_CASE", "PascalCase"] },

                // functions and variables holding functions: camelCase
                { selector: "function",                       format: ["camelCase"] },
                { selector: "variable", types: ["function"],  format: ["camelCase"] },
                { selector: "parameter", types: ["function"], format: ["camelCase"], leadingUnderscore: "allow" },

                // classes, interfaces, types, enums, type parameters (your type_T is snake_case-like)
                { selector: "typeLike",      format: ["PascalCase"] },
                { selector: "typeParameter", format: null, custom: { regex: "^type_[A-Z]\\w*$", match: true } },
                { selector: "enumMember",    format: ["UPPER_CASE", "PascalCase"] },

                // methods: camelCase; fields and getters/setters: snake_case
                { selector: ["classMethod", "objectLiteralMethod", "typeMethod"], format: ["camelCase"] },
                { selector: ["classProperty", "parameterProperty", "accessor"],   format: ["snake_case", "UPPER_CASE"] },

                // booleans: snake_case with a question-like prefix
                {
                    selector: ["variable", "parameter", "classProperty", "parameterProperty", "accessor"],
                    types:    ["boolean"],
                    format:   ["snake_case"],
                    prefix:   ["is_", "are_", "has_", "can_", "should_"],
                },

                // imports keep whatever name the library uses (Svelte components are PascalCase)
                { selector: "import", format: ["camelCase", "PascalCase", "snake_case"] },

                // destructured names follow their source (e.g. Svelte props like onDelete)
                { selector: "variable", modifiers: ["destructured"], format: ["snake_case", "camelCase"] },

                // object keys and DTO fields often mirror external formats (JSON, HTTP headers)
                { selector: ["objectLiteralProperty", "typeProperty"], format: ["snake_case", "camelCase"] },
                { selector: ["objectLiteralProperty", "typeProperty"], modifiers: ["requiresQuotes"], format: null },

                // companion objects: `type X` + `const X = {...}`
                { selector: "variable", modifiers: ["const"], format: ["snake_case", "UPPER_CASE", "PascalCase"] },

                // fields holding functions are camelCase, same as variables holding functions (isOnline)
                { selector: ["classProperty", "parameterProperty"], types: ["function"], format: ["camelCase"] },

                // HTTP header names keep their spelling
                { selector: "objectLiteralProperty", filter: { regex: "^(Authorization|Content-Type|Accept)$", match: true }, format: null },
            ],

            // ---- formatting ----
            "@stylistic/brace-style": ["error", "allman", { allowSingleLine: true }],
            "@stylistic/semi":        ["error", "never"],
            "@stylistic/quotes":      ["error", "double", { avoidEscape: true }],
        },
    },
    
    
    // SvelteKit's route files export options with names it defines (ssr, prerender, trailingSlash, load, …)
    {
        files: [
            "**/+page.ts",
            "**/+page.server.ts",
            "**/+layout.ts",
            "**/+layout.server.ts",
            "**/+server.ts",
        ],
        rules: {
            "@typescript-eslint/naming-convention": "off",
        },
    },


    // ---- plain JavaScript config files aren't part of any tsconfig ---------
    {
        files: ["**/*.js", "**/*.mjs"],
        extends: [ts.configs.disableTypeChecked],
        rules: {
            "@typescript-eslint/explicit-function-return-type": "off",
        },
    },


    {
        files: ["**/tests/**/*.ts"],
        rules: {
            // `expect(mock.method).toHaveBeenCalled()` is not an unbound call
            "@typescript-eslint/unbound-method": "off",
        },
    },
)
