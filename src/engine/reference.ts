/**
 * Parsers for Google's `.md.txt` documentation pages (metrics, segments,
 * release notes). Pure functions over text so they unit-test without network.
 */

export interface FieldDoc {
  name: string;
  category: string;
  dataType: string;
  selectable: boolean;
  filterable: boolean;
  sortable: boolean;
  repeated: boolean;
  description: string;
  resources: string[];
  segments: string[];
}

const cap = (text: string, key: string): boolean => new RegExp(`${key}: (True|False)`).exec(text)?.[1] === "True";

/** Parse `## <field>` sections of the metrics / segments reference pages. */
export function parseFieldDocs(text: string): FieldDoc[] {
  const docs: FieldDoc[] = [];
  const sections = text.split(/\n(?=## [a-z])/);
  for (const section of sections) {
    const header = /^## ([a-z][a-z0-9_.]*)\s*\n/.exec(section);
    if (header === null || header[1] === undefined) continue;
    const name = header[1];
    const start = section.indexOf("Field description");
    if (start < 0) continue;
    const body = section.slice(start);
    const category = /Category`([A-Z_]+)`/.exec(body)?.[1] ?? "";
    const dataType = /Data Type`([A-Z_0-9]+)`/.exec(body)?.[1] ?? "";
    const description = body
      .slice("Field description".length, body.indexOf("Category`"))
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
    const resourcesBlock = /\*\*Resources:\*\* ([^\n]*(?:\n(?!\\n|\n)[^\n*][^\n]*)*)/.exec(body)?.[1] ?? "";
    const segmentsBlock = /\*\*Segments:\*\* ([^\n]*(?:\n(?!\\n|\n)[^\n*][^\n]*)*)/.exec(body)?.[1] ?? "";
    docs.push({
      name,
      category,
      dataType,
      selectable: cap(body, "Selectable"),
      filterable: cap(body, "Filterable"),
      sortable: cap(body, "Sortable"),
      repeated: cap(body, "Repeated"),
      description,
      resources: [...resourcesBlock.matchAll(/\[([a-z0-9_]+)\]\(/g)].map((m) => m[1] ?? ""),
      segments: segmentsBlock
        .split(/[,，\s]+/)
        .map((s) => s.trim())
        .filter((s) => /^segments\.[a-z0-9_]+$/.test(s)),
    });
  }
  return docs;
}

export interface Release {
  version: string;
  date: string;
  breaking: string;
}

export interface ReleaseFeature {
  feature: string;
  type: string;
  description: string;
}

/** Parse the "Release summary and quick links" table. */
export function parseReleaseSummary(text: string): Release[] {
  const releases: Release[] = [];
  for (const line of text.split("\n")) {
    const match = /^\|\s*\*\*\[([^\]]+)\]\([^)]*\)\*\*\s*(?:\(Latest\))?\s*\|\s*([\d-]+)\s*\|\s*([^|]*)\|/.exec(line);
    if (match === null || match[1] === undefined) continue;
    releases.push({ version: match[1], date: match[2] ?? "", breaking: (match[3] ?? "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim() });
  }
  return releases;
}

/** Parse one `### vX.Y (date)` section's "Features and updates" table. */
export function parseReleaseFeatures(text: string, version: string): ReleaseFeature[] {
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const start = new RegExp(`^### ${escaped} \\(`, "m").exec(text);
  if (start === null) return [];
  const rest = text.slice(start.index + start[0].length);
  const end = rest.search(/\n### |\n## /);
  const section = end >= 0 ? rest.slice(0, end) : rest;
  const features: ReleaseFeature[] = [];
  let group = "";
  for (const line of section.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cells = line
      .slice(1, line.endsWith("|") ? -1 : undefined)
      .split(/(?<!\\)\|/)
      .map((c) => c.trim());
    if (cells.length < 3 || /^-+$/.test(cells[1] ?? "") || cells[0] === "Features and updates") continue;
    if ((cells[1] ?? "") === "" && (cells[2] ?? "") === "") {
      group = (cells[0] ?? "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
      continue;
    }
    features.push({
      feature: `${group ? `${group}: ` : ""}${(cells[0] ?? "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")}`,
      type: (cells[1] ?? "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"),
      description: (cells.slice(2).join(" | ")).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim(),
    });
  }
  return features;
}

export function stripMarkdownLinks(text: string): string {
  return text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
}
