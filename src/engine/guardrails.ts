import { AxiError } from "axi-sdk-js";
import { chunks, validateNumericId } from "../lib/ids.js";
import type { CommandContext } from "../context.js";
import { DEFAULT_MAX_ROWS, runSearch, type SearchOptions } from "./search.js";
import { redact } from "../lib/env.js";

/**
 * Guardrails ported from google-ads-mcp's criteria tools: shared-set
 * verification, blast-radius disclosure (affected ENABLED campaigns),
 * positive-keyword conflict detection, and fail-closed REMOVE checks.
 */

export const MAX_DISPLAY_ITEMS = 10;
export const GAQL_IN_CHUNK_SIZE = 200;
export const MAX_CONFLICT_CAMPAIGN_IDS = 50;

export const NEGATIVE_SHARED_SET_TYPES = new Set(["NEGATIVE_KEYWORDS", "NEGATIVE_PLACEMENTS", "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS"]);
export const NEGATIVE_KEYWORD_SHARED_SET_TYPES = new Set(["NEGATIVE_KEYWORDS", "ACCOUNT_LEVEL_NEGATIVE_KEYWORDS"]);
export const CAMPAIGN_ATTACHABLE_NEGATIVE_SHARED_SET_TYPES = new Set(["NEGATIVE_KEYWORDS", "NEGATIVE_PLACEMENTS"]);
export const ACCOUNT_ATTACHABLE_NEGATIVE_SHARED_SET_TYPES = new Set(["ACCOUNT_LEVEL_NEGATIVE_KEYWORDS", "NEGATIVE_PLACEMENTS"]);
const ACCOUNT_CRITERION_TYPES = new Set(["NEGATIVE_KEYWORD_LIST", "PLACEMENT_LIST"]);

export interface SharedSetInfo {
  id: string;
  name: string;
  typeName: string;
  statusName: string;
  memberCount: number;
  referenceCount: number;
}

export interface CampaignSummary {
  id: string;
  name: string;
  statusName: string;
}

export interface ActiveKeyword {
  text: string;
  matchType: string;
  adGroupId: string;
  adGroupName: string;
  campaignId: string;
  campaignName: string;
}

export interface KeywordConflict {
  negativeText: string;
  negativeMatchType: string;
  blockedPositives: ActiveKeyword[];
}

export interface ExistingCriterionInfo {
  resourceName: string;
  typeName: string;
  negative: boolean | undefined;
  keywordText: string | undefined;
  keywordMatchType: string | undefined;
  sharedSetType?: string;
}

export const enumName = (value: unknown): string => (typeof value === "string" ? value.trim().toUpperCase() : "");

type View = { timeoutMs: number; loginCustomerId?: string; linkedCustomerId?: string };

async function query(ctx: CommandContext, customerId: string, q: string, view: View, commandPath: string): Promise<Record<string, unknown>[]> {
  const options: SearchOptions = { ...view, customerId, query: q, commandPath, maxRows: DEFAULT_MAX_ROWS };
  return (await runSearch(ctx, options)).rows;
}

const str = (value: unknown): string => (value === undefined || value === null ? "" : String(value));
const num = (value: unknown): number => (typeof value === "number" ? value : Number(value) || 0);

export async function fetchSharedSetInfo(ctx: CommandContext, customerId: string, sharedSetId: string, view: View, commandPath: string): Promise<SharedSetInfo | undefined> {
  const safeId = validateNumericId(sharedSetId, "shared_set_id");
  const rows = await query(
    ctx,
    customerId,
    `SELECT shared_set.id, shared_set.name, shared_set.type, shared_set.status, shared_set.member_count, shared_set.reference_count FROM shared_set WHERE shared_set.id = ${safeId} LIMIT 1`,
    view,
    commandPath,
  );
  const row = rows[0];
  if (row === undefined) return undefined;
  return {
    id: row["shared_set.id"] !== undefined ? String(row["shared_set.id"]) : safeId,
    name: str(row["shared_set.name"]),
    typeName: enumName(row["shared_set.type"]),
    statusName: enumName(row["shared_set.status"]),
    memberCount: num(row["shared_set.member_count"]),
    referenceCount: num(row["shared_set.reference_count"]),
  };
}

export async function fetchSharedSetAttachedCampaigns(ctx: CommandContext, customerId: string, sharedSetId: string, view: View, commandPath: string): Promise<CampaignSummary[]> {
  const safeId = validateNumericId(sharedSetId, "shared_set_id");
  const rows = await query(
    ctx,
    customerId,
    `SELECT campaign.id, campaign.name, campaign.status FROM campaign_shared_set WHERE shared_set.id = ${safeId} AND campaign_shared_set.status = 'ENABLED' LIMIT 1000`,
    view,
    commandPath,
  );
  return rows.map((row) => ({ id: str(row["campaign.id"]), name: str(row["campaign.name"]), statusName: enumName(row["campaign.status"]) }));
}

export async function fetchCampaignsByIds(ctx: CommandContext, customerId: string, campaignIds: string[], view: View, commandPath: string): Promise<Map<string, CampaignSummary>> {
  const safeIds = campaignIds.map((id) => validateNumericId(id, "campaign_ids"));
  const result = new Map<string, CampaignSummary>();
  for (const chunk of chunks(safeIds, GAQL_IN_CHUNK_SIZE)) {
    const rows = await query(ctx, customerId, `SELECT campaign.id, campaign.name, campaign.status FROM campaign WHERE campaign.id IN (${chunk.join(", ")})`, view, commandPath);
    for (const row of rows) {
      const id = str(row["campaign.id"]);
      result.set(id, { id, name: str(row["campaign.name"]), statusName: enumName(row["campaign.status"]) });
    }
  }
  return result;
}

export async function fetchEnabledAccountCampaigns(ctx: CommandContext, customerId: string, view: View, commandPath: string): Promise<CampaignSummary[]> {
  const rows = await query(ctx, customerId, "SELECT campaign.id, campaign.name, campaign.status FROM campaign WHERE campaign.status = 'ENABLED' LIMIT 1000", view, commandPath);
  return rows.map((row) => ({ id: str(row["campaign.id"]), name: str(row["campaign.name"]), statusName: enumName(row["campaign.status"]) || "ENABLED" }));
}

/** CustomerNegativeCriterion resource name linking a SharedSet to the account, if any. */
export async function fetchAccountSharedSetCriterionRn(ctx: CommandContext, customerId: string, sharedSetId: string, criterionType: string, view: View, commandPath: string): Promise<string | undefined> {
  if (!ACCOUNT_CRITERION_TYPES.has(criterionType)) {
    throw new Error(`internal: unsupported account criterion type ${criterionType}`);
  }
  const safeId = validateNumericId(sharedSetId, "shared_set_id");
  const expected = `customers/${customerId}/sharedSets/${safeId}`;
  const selectField = criterionType === "NEGATIVE_KEYWORD_LIST" ? "customer_negative_criterion.negative_keyword_list.shared_set" : "customer_negative_criterion.placement_list.shared_set";
  const rows = await query(
    ctx,
    customerId,
    `SELECT customer_negative_criterion.resource_name, ${selectField} FROM customer_negative_criterion WHERE customer_negative_criterion.type = '${criterionType}' LIMIT 100`,
    view,
    commandPath,
  );
  for (const row of rows) {
    if (str(row[selectField]) === expected) return str(row["customer_negative_criterion.resource_name"]);
  }
  return undefined;
}

export async function fetchSharedSetKeywords(ctx: CommandContext, customerId: string, sharedSetId: string, view: View, commandPath: string): Promise<Array<[string, string]>> {
  const safeId = validateNumericId(sharedSetId, "shared_set_id");
  const rows = await query(
    ctx,
    customerId,
    `SELECT shared_criterion.keyword.text, shared_criterion.keyword.match_type FROM shared_criterion WHERE shared_set.id = ${safeId} AND shared_criterion.type = 'KEYWORD' LIMIT 5000`,
    view,
    commandPath,
  );
  const keywords: Array<[string, string]> = [];
  for (const row of rows) {
    const text = str(row["shared_criterion.keyword.text"]).trim();
    const matchType = enumName(row["shared_criterion.keyword.match_type"]);
    if (text.length > 0 && ["EXACT", "PHRASE", "BROAD"].includes(matchType)) keywords.push([text, matchType]);
  }
  return keywords;
}

export async function fetchActivePositiveKeywords(
  ctx: CommandContext,
  customerId: string,
  scope: { campaignIds?: string[]; adGroupId?: string; accountWide?: boolean },
  view: View,
  commandPath: string,
): Promise<ActiveKeyword[]> {
  const selectClause = "SELECT ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group.id, ad_group.name, campaign.id, campaign.name FROM ad_group_criterion";
  const baseFilters = "ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status = 'ENABLED' AND ad_group.status = 'ENABLED'";
  const queries: string[] = [];
  if (scope.adGroupId !== undefined) {
    const safeAdGroup = validateNumericId(scope.adGroupId, "ad_group_id");
    queries.push(`${selectClause} WHERE ad_group.id = ${safeAdGroup} AND ${baseFilters} LIMIT 10000`);
  } else if (scope.campaignIds !== undefined) {
    const safeCampaigns = scope.campaignIds.slice(0, MAX_CONFLICT_CAMPAIGN_IDS).map((id) => validateNumericId(id, "campaign_ids"));
    if (safeCampaigns.length === 0) return [];
    for (const chunk of chunks(safeCampaigns, GAQL_IN_CHUNK_SIZE)) {
      queries.push(`${selectClause} WHERE campaign.id IN (${chunk.join(", ")}) AND ${baseFilters} LIMIT 10000`);
    }
  } else if (scope.accountWide) {
    queries.push(`${selectClause} WHERE campaign.status = 'ENABLED' AND ${baseFilters} LIMIT 10000`);
  } else {
    return [];
  }
  const results: ActiveKeyword[] = [];
  for (const q of queries) {
    for (const row of await query(ctx, customerId, q, view, commandPath)) {
      const text = str(row["ad_group_criterion.keyword.text"]).trim();
      if (text.length === 0) continue;
      results.push({
        text,
        matchType: enumName(row["ad_group_criterion.keyword.match_type"]),
        adGroupId: str(row["ad_group.id"]),
        adGroupName: str(row["ad_group.name"]),
        campaignId: str(row["campaign.id"]),
        campaignName: str(row["campaign.name"]),
      });
    }
  }
  return results;
}

const LEVEL_PREFIXES: Record<string, string> = { CAMPAIGN: "campaignCriteria", AD_GROUP: "adGroupCriteria", SHARED_SET: "sharedCriteria" };

/** Existing criterion metadata for safe REMOVE verification (names already validated by the caller). */
export async function fetchExistingCriteriaForRemove(
  ctx: CommandContext,
  customerId: string,
  level: string,
  resourceNames: string[],
  view: View,
  commandPath: string,
): Promise<Map<string, ExistingCriterionInfo>> {
  const prefix = LEVEL_PREFIXES[level];
  if (prefix === undefined) throw new Error(`internal: unsupported criterion level ${level}`);
  const result = new Map<string, ExistingCriterionInfo>();
  for (const chunk of chunks(resourceNames, GAQL_IN_CHUNK_SIZE)) {
    const quoted = chunk.map((rn) => `'${rn}'`).join(", ");
    if (level === "CAMPAIGN") {
      const rows = await query(
        ctx,
        customerId,
        `SELECT campaign_criterion.resource_name, campaign_criterion.negative, campaign_criterion.type, campaign_criterion.keyword.text, campaign_criterion.keyword.match_type FROM campaign_criterion WHERE campaign_criterion.resource_name IN (${quoted})`,
        view,
        commandPath,
      );
      for (const row of rows) {
        const rn = str(row["campaign_criterion.resource_name"]);
        result.set(rn, {
          resourceName: rn,
          typeName: enumName(row["campaign_criterion.type"]),
          negative: row["campaign_criterion.negative"] === true,
          keywordText: str(row["campaign_criterion.keyword.text"]) || undefined,
          keywordMatchType: enumName(row["campaign_criterion.keyword.match_type"]) || undefined,
        });
      }
    } else if (level === "AD_GROUP") {
      const rows = await query(
        ctx,
        customerId,
        `SELECT ad_group_criterion.resource_name, ad_group_criterion.negative, ad_group_criterion.type, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type FROM ad_group_criterion WHERE ad_group_criterion.resource_name IN (${quoted})`,
        view,
        commandPath,
      );
      for (const row of rows) {
        const rn = str(row["ad_group_criterion.resource_name"]);
        result.set(rn, {
          resourceName: rn,
          typeName: enumName(row["ad_group_criterion.type"]),
          negative: row["ad_group_criterion.negative"] === true,
          keywordText: str(row["ad_group_criterion.keyword.text"]) || undefined,
          keywordMatchType: enumName(row["ad_group_criterion.keyword.match_type"]) || undefined,
        });
      }
    } else {
      const rows = await query(
        ctx,
        customerId,
        `SELECT shared_criterion.resource_name, shared_criterion.type, shared_criterion.keyword.text, shared_criterion.keyword.match_type, shared_set.type FROM shared_criterion WHERE shared_criterion.resource_name IN (${quoted})`,
        view,
        commandPath,
      );
      for (const row of rows) {
        const rn = str(row["shared_criterion.resource_name"]);
        result.set(rn, {
          resourceName: rn,
          typeName: enumName(row["shared_criterion.type"]),
          negative: true,
          keywordText: str(row["shared_criterion.keyword.text"]) || undefined,
          keywordMatchType: enumName(row["shared_criterion.keyword.match_type"]) || undefined,
          sharedSetType: enumName(row["shared_set.type"]) || undefined,
        });
      }
    }
  }
  return result;
}

/** Single-word BROAD negatives block every query containing the word, in any order. */
export function isSingleWordBroad(text: string, matchType: string): boolean {
  return matchType.toUpperCase() === "BROAD" && text.trim().split(/\s+/).length === 1;
}

/**
 * Token-level negative keyword matching rules:
 * EXACT: same token sequence; PHRASE: contiguous subsequence; BROAD: every
 * negative token appears somewhere in the positive tokens.
 */
export function keywordBlocksPositive(negText: string, negMatchType: string, posText: string): boolean {
  const negTokens = negText.trim().toLowerCase().split(/\s+/);
  const posTokens = posText.trim().toLowerCase().split(/\s+/);
  if (negTokens.length === 0 || posTokens.length === 0) return false;
  const mt = negMatchType.toUpperCase();
  if (mt === "EXACT") return negTokens.join(" ") === posTokens.join(" ");
  if (mt === "PHRASE") {
    const needle = ` ${negTokens.join(" ")} `;
    return ` ${posTokens.join(" ")} `.includes(needle);
  }
  if (mt === "BROAD") {
    const posSet = new Set(posTokens);
    return negTokens.every((tok) => posSet.has(tok));
  }
  return false;
}

export function findPositiveKeywordConflicts(proposed: Array<[string, string]>, activePositives: ActiveKeyword[]): KeywordConflict[] {
  const conflicts: KeywordConflict[] = [];
  if (proposed.length === 0 || activePositives.length === 0) return conflicts;
  for (const [negText, negMatchType] of proposed) {
    const blocked = activePositives.filter((pos) => keywordBlocksPositive(negText, negMatchType, pos.text));
    if (blocked.length > 0) conflicts.push({ negativeText: negText, negativeMatchType: negMatchType, blockedPositives: blocked });
  }
  return conflicts;
}

export function formatCampaignList(campaigns: CampaignSummary[], maxItems = MAX_DISPLAY_ITEMS): string {
  const shown = campaigns.slice(0, maxItems).map((c) => (c.name ? `${c.name} (${c.id})` : `Campaign ${c.id}`));
  const summary = shown.join(", ");
  const remaining = campaigns.length - maxItems;
  return remaining > 0 ? `${summary} (+${remaining} more)` : summary;
}

export function formatBlastRadius(
  enabledCampaigns: CampaignSummary[],
  opts: { totalAttached?: number; totalLabel?: string; nonEnabledLabel?: string; accountWide?: boolean } = {},
): string {
  const prefix = opts.accountWide ? "Account-wide: " : "";
  const enabledCount = enabledCampaigns.length;
  if (enabledCount === 0) {
    return opts.totalAttached ? `${prefix}0 ENABLED campaigns (${opts.totalAttached} ${opts.nonEnabledLabel ?? "non-enabled attached campaign(s)"})` : `${prefix}0 ENABLED campaigns`;
  }
  const names = formatCampaignList(enabledCampaigns);
  const extra = opts.totalAttached !== undefined && opts.totalAttached > enabledCount ? ` (out of ${opts.totalAttached} ${opts.totalLabel ?? "total attached"})` : "";
  return `${prefix}${enabledCount} ENABLED campaign(s)${extra}: ${names}`;
}

export function formatConflictWarnings(conflicts: KeywordConflict[], maxConflicts = MAX_DISPLAY_ITEMS, maxSamples = 3): string {
  const parts: string[] = [];
  for (const conflict of conflicts.slice(0, maxConflicts)) {
    const samples = conflict.blockedPositives.slice(0, maxSamples).map((pos) => `[${pos.matchType}] '${pos.text}'${pos.adGroupName ? ` in ${pos.adGroupName}` : ""}`);
    const more = conflict.blockedPositives.length - maxSamples;
    const sampleStr = samples.join(", ") + (more > 0 ? ` (+${more} more)` : "");
    parts.push(`[${conflict.negativeMatchType}] '${conflict.negativeText}' blocks ${conflict.blockedPositives.length} active positive keyword(s): ${sampleStr}`);
  }
  const remaining = conflicts.length - maxConflicts;
  if (remaining > 0) parts.push(`(+${remaining} more conflicting negative keyword(s))`);
  return parts.join("; ");
}

/** Wrap a lookup failure so the proposal names the check that failed. */
export function guardrailError(action: string, error: unknown, secrets: readonly string[]): AxiError {
  if (error instanceof AxiError) {
    return new AxiError(`${action}: ${error.message}`, error.code, error.suggestions);
  }
  const message = error instanceof Error ? error.message : String(error);
  return new AxiError(`${action}: ${redact(message, secrets)}`, "API_ERROR", ["Retry, or run `google-ads-axi search` manually to inspect the account"]);
}
