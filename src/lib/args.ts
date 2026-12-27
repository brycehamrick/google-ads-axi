import { parseArgs } from "node:util";
import { AxiError } from "axi-sdk-js";

/**
 * Shared flag parsing built on node:util parseArgs in strict mode.
 *
 * AXI principle 6: unknown flags fail loud as VALIDATION_ERROR (exit 2) with
 * the valid flag set for the command, and nothing ever prompts.
 */

export interface FlagDefinition {
  type: "string" | "boolean";
  /** Collect repeated occurrences into an array. string type only. */
  multiple?: boolean;
  short?: string;
}

export type FlagValue = string | boolean | string[] | undefined;
export type FlagValues = Record<string, FlagValue>;

export interface ParsedFlags {
  values: FlagValues;
  positionals: string[];
}

type ParseOptions = Record<string, { type: "string" | "boolean"; multiple?: boolean; short?: string }>;

function buildOptions(flags: Record<string, FlagDefinition>): ParseOptions {
  const options: ParseOptions = {};
  for (const [name, def] of Object.entries(flags)) {
    if (def.short && name.length === 1) {
      throw new Error(`internal: long flag ${name} must not be single-char`);
    }
    if (def.short) {
      if (flags[def.short]) {
        throw new Error(`internal: short flag -${def.short} collides with --${def.short}`);
      }
      const short: ParseOptions[string] = { type: def.type };
      if (def.multiple) short.multiple = true;
      options[def.short] = short;
    }
    const option: ParseOptions[string] = { type: def.type };
    if (def.multiple) option.multiple = true;
    options[name] = option;
  }
  return options;
}

export function parseFlags(argv: string[], commandPath: string, flags: Record<string, FlagDefinition>): ParsedFlags {
  try {
    const parsed = parseArgs({ args: argv, options: buildOptions(flags), strict: true, allowPositionals: true });
    const values: FlagValues = {};
    for (const [key, value] of Object.entries(parsed.values)) {
      values[key] = value as FlagValue;
    }
    return { values, positionals: parsed.positionals };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes("Unknown option") ||
      message.includes("Option") ||
      codeOf(error) === "ERR_PARSE_ARGS_UNKNOWN_OPTION" ||
      codeOf(error) === "ERR_PARSE_ARGS_INVALID_OPTION_VALUE"
    ) {
      const valid = Object.entries(flags)
        .map(([name, def]) => (def.type === "boolean" ? `--${name}` : `--${name} <${name}>${def.multiple ? " (repeatable)" : ""}`))
        .sort()
        .join(", ");
      throw new AxiError(`${commandPath}: ${message}`, "VALIDATION_ERROR", [`Valid flags for ${commandPath}: ${valid || "(none)"}`]);
    }
    throw new AxiError(`${commandPath}: ${message}`, "VALIDATION_ERROR");
  }
}

function codeOf(error: unknown): string | undefined {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

export function stringOf(values: FlagValues, name: string): string | undefined {
  const value = values[name];
  if (value === undefined || typeof value === "boolean") return undefined;
  return Array.isArray(value) ? value[value.length - 1] : value;
}

export function requireString(values: FlagValues, name: string, commandPath: string): string | undefined {
  const value = stringOf(values, name);
  if (value === undefined) return undefined;
  if (value.trim().length === 0) {
    throw new AxiError(`--${name} requires a non-empty value`, "VALIDATION_ERROR", [`Run \`${commandPath} --help\` for usage`]);
  }
  return value.trim();
}

/** Like requireString, but the flag must be present. */
export function requiredString(values: FlagValues, name: string, commandPath: string): string {
  const value = requireString(values, name, commandPath);
  if (value === undefined) {
    throw new AxiError(`--${name} is required`, "VALIDATION_ERROR", [`Run \`${commandPath} --help\` for usage`]);
  }
  return value;
}

/** Every occurrence of a repeatable string flag, trimmed and non-empty. */
export function stringList(values: FlagValues, name: string): string[] {
  const value = values[name];
  if (value === undefined || typeof value === "boolean") return [];
  return (Array.isArray(value) ? value : [value]).map((item) => item.trim()).filter((item) => item.length > 0);
}

export function flagGiven(values: FlagValues, name: string): boolean {
  return values[name] !== undefined;
}

export function optionalInt(values: FlagValues, name: string, opts: { min: number; max: number }): number | undefined {
  const value = stringOf(values, name);
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(value.trim())) {
    throw new AxiError(`--${name} requires an integer, got: ${value}`, "VALIDATION_ERROR");
  }
  const n = Number(value.trim());
  if (n < opts.min || n > opts.max) {
    throw new AxiError(`--${name} must be between ${opts.min} and ${opts.max}, got: ${n}`, "VALIDATION_ERROR");
  }
  return n;
}

export function oneOf<T extends string>(values: FlagValues, name: string, allowed: readonly T[], label?: string): T | undefined {
  const value = stringOf(values, name);
  if (value === undefined) return undefined;
  if (!allowed.includes(value as T)) {
    throw new AxiError(`--${name} must be one of: ${allowed.join(", ")} (got: ${value})`, "VALIDATION_ERROR", label ? [label] : undefined);
  }
  return value as T;
}

/** Enum positional (subcommand or verb) with a clear error listing valid values. */
export function positionalOneOf<T extends string>(positionals: string[], index: number, allowed: readonly T[], commandPath: string, label: string): T | undefined {
  const value = positionals[index];
  if (value === undefined) return undefined;
  if (!allowed.includes(value as T)) {
    throw new AxiError(`${commandPath}: unknown ${label} "${value}"`, "VALIDATION_ERROR", [`Valid: ${allowed.join(", ")}`]);
  }
  return value as T;
}

export function splitCsv(value: FlagValue): string[] {
  if (value === undefined || typeof value === "boolean") return [];
  const parts = Array.isArray(value) ? value : [value];
  return parts
    .flatMap((part) => part.split(","))
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/**
 * Split "k=v,k2=v2" pairs on commas that start a new key, so values may
 * contain commas (a CSV of ids or a long string).
 */
export function splitPairs(value: FlagValue): string[] {
  if (value === undefined || typeof value === "boolean") return [];
  const parts = Array.isArray(value) ? value : [value];
  return parts
    .flatMap((part) => part.split(/\s*,\s*(?=[A-Za-z_$][\w.$-]*=)/))
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/**
 * True for the spellings that ask a command or subcommand for its help.
 * Declared as a `undefined` predicate so callers come out of the help branch with a `string`.
 */
export function isHelpArg(value: string | undefined): value is undefined {
  return value === undefined || value === "help" || value === "--help" || value === "-h";
}

export function requirePositional(positionals: string[], index: number, label: string, commandPath: string): string {
  const value = positionals[index];
  if (value === undefined || value.trim().length === 0) {
    throw new AxiError(`${commandPath}: missing <${label}>`, "VALIDATION_ERROR", [`Run \`${commandPath} --help\` for usage`]);
  }
  return value.trim();
}

export function forbidExtraPositionals(positionals: string[], expected: number, commandPath: string): void {
  if (positionals.length > expected) {
    throw new AxiError(
      `${commandPath}: unexpected argument${positionals.length - expected > 1 ? "s" : ""}: ${positionals.slice(expected).join(" ")}`,
      "VALIDATION_ERROR",
      [`Run \`${commandPath} --help\` for usage`],
    );
  }
}

/** Gate mutations behind an explicit --confirm (single invocation, no memory). */
export function requireConfirm(values: FlagValues, commandPath: string, preview: string): void {
  if (values["confirm"] !== true) {
    throw new AxiError(`${commandPath} requires --confirm to proceed`, "VALIDATION_ERROR", [`Would ${preview}`, `Rerun with --confirm to apply`]);
  }
}

export function parseJsonFlag(values: FlagValues, name: string): Record<string, unknown> | undefined {
  const value = stringOf(values, name);
  if (value === undefined) return undefined;
  const parsed = parseJsonText(value, name);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new AxiError(`--${name} must be a JSON object`, "VALIDATION_ERROR", [`Quote the JSON in single quotes so the shell leaves it untouched`]);
  }
  return parsed as Record<string, unknown>;
}

export function parseJsonArrayFlag(values: FlagValues, name: string): unknown[] | undefined {
  const value = stringOf(values, name);
  if (value === undefined) return undefined;
  const parsed = parseJsonText(value, name);
  if (!Array.isArray(parsed)) {
    throw new AxiError(`--${name} must be a JSON array`, "VALIDATION_ERROR", [`Quote the JSON in single quotes so the shell leaves it untouched`]);
  }
  return parsed;
}

export function parseJsonText(text: string, name: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new AxiError(`--${name} must be valid JSON, got: ${text.slice(0, 120)}`, "VALIDATION_ERROR", [
      "Quote the JSON in single quotes so the shell leaves it untouched",
    ]);
  }
}

/** Read a JSON object or array from a file path flag (`@file` style). */
export function parseJsonFileFlag(values: FlagValues, name: string, readFile: (path: string) => string): unknown {
  const value = stringOf(values, name);
  if (value === undefined) return undefined;
  const path = value.startsWith("@") ? value.slice(1) : value;
  let text: string;
  try {
    text = readFile(path);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new AxiError(`--${name}: cannot read ${path}: ${message}`, "VALIDATION_ERROR", [`Pass inline JSON instead, e.g. --${name} '[...]'`]);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new AxiError(`--${name}: ${path} is not valid JSON`, "VALIDATION_ERROR");
  }
}
