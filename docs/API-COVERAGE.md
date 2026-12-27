# API coverage

Generated from the Google Ads API v26 discovery document (revision 20261216) by `npm run catalog:generate` - do not edit by hand.

`google-ads-axi` exposes every Google Ads REST method through a catalog-driven generic
engine, then layers friendlier commands over the ones agents use most. Every row
below is callable today:

```
google-ads-axi <resource> <verb> [--customer <id>] [--body <json>] [--set k=v] [--operations <json>]
google-ads-axi <resource> --help                       # verbs, request fields, gating
google-ads-axi resources                                # the catalog itself, grouped
```

- **101 resources**, **177 REST methods**
- 79 `mutate` endpoints (one per collection), 79 other custom verbs, 3 list / 2 get
- 124 mutating verbs - every one requires `--confirm`, is refused locally under `GOOGLE_ADS_READ_ONLY=true`, and 92 of them accept `--dry-run` (the API's `validateOnly` dry run)
- 3 paged verbs (`--page-token`, `--page-size`)
- 41 POST verbs that only read or compute (search, suggestions, forecasts, generate*) and need no `--confirm`

## Conventions

| Generic verb | What it does |
| --- | --- |
| `<resource> mutate --body <json> [--dry-run] --confirm` | POST `<collection>:mutate`; body is the request message (`operations`, `partialFailure`, `responseContentType`). `--operations <json-array>` is a shortcut for `{"operations": [...]}`. `--dry-run` sets `validateOnly: true` (server-side validation, no changes, no `--confirm`). |
| `<resource> <custom verb> --body <json>` / `--set k=v` | any other method; `--set` takes individual request fields (JSON-typed values). Read-like verbs over POST (suggestions, forecasts, generate*) need no `--confirm`. |
| `<resource> <verb> <id>` / `--id <id>` | verbs bound to a single item (`promote`, `run`, `cancel`, `get`, ...); bare ids expand to `customers/{customer}/<collection>/{id}` |
| `list` / `get` | GET endpoints (paymentsAccounts, invoices, operations, googleAdsFields.get) |

`--customer <id>` (or `GOOGLE_ADS_CUSTOMER_ID`) supplies the `{customersId}` path
placeholder; without either, the CLI uses the only account the credentials can
access, and otherwise asks for the flag. Request bodies use proto JSON
(camelCase; snake_case is accepted and normalised). Field names are validated
locally against the discovery schema before any network call.

## Curated commands

| Command | Generic coverage it improves on |
| --- | --- |
| `search` | GAQL: raw `--query` or structured `--resource --fields --where --order-by --limit`; streams by default, flattened rows, summary row, paged mode |
| `fields` | selectable / filterable / sortable fields per resource (attributes + compatible metrics and segments), live resource list, field details |
| `customers` | `list` accessible accounts, `get` account details, `clients` under a manager |
| `campaigns` | `list` with status / channel filters and optional metrics, `get` with budget; everything else falls through to the generic engine |
| `assets` | `list`, `get`, `create` (TEXT, IMAGE, YOUTUBE_VIDEO, SITELINK, CALLOUT, STRUCTURED_SNIPPET + `--extra` for other types), `upload-video` (resumable upload with `--wait`) |
| `labels` | `list`, `create`, `update`, `remove`, `attach`, `detach` (campaign / customer / ad group / ad group criterion associations) |
| `negative-keywords` | `list`, `add`, `remove` across CAMPAIGN, AD_GROUP, SHARED_SET with conflict, blast-radius, and single-word-BROAD guardrails |
| `shared-sets` | `list`, `create`, `rename`, `remove`, `attach`, `detach`, `attach-account`, `detach-account` for negative shared sets |
| `operations` | `get`, `wait`, `cancel`, `list` for long-running operations |
| `resources` | the catalog, grouped |
| `reference` | metrics and segments reference (parsed from Google's docs), release notes |
| `discovery` | the live discovery document, summarised |
| `api` | raw REST escape hatch: `api get\|post\|patch\|delete <path>` |

## Resources

### Account & access

| Resource | Verbs |
| --- | --- |
| `accountBudgetProposals` - Account Budget Proposals | mutate 🔒 ✓dry-run |
| `accountLinks` - Account Links | create 🔒, mutate 🔒 ✓dry-run |
| `billingSetups` - Billing Setups | mutate 🔒 |
| `CampaignGoalConfigs` - Campaign Goal Configs | mutate 🔒 ✓dry-run |
| `conversionGoalCampaignConfigs` - Conversion Goal Campaign Configs | mutate 🔒 ✓dry-run |
| `customConversionGoals` - Custom Conversion Goals | mutate 🔒 ✓dry-run |
| `customerAssets` - Customer Assets | mutate 🔒 ✓dry-run |
| `customerAssetSets` - Customer Asset Sets | mutate 🔒 ✓dry-run |
| `customerBudgetNetworkSettings` - Customer Budget Network Settings | mutate 🔒 ✓dry-run |
| `customerClientLinks` - Customer Client Links | mutate 🔒 ✓dry-run |
| `customerConversionGoals` - Customer Conversion Goals | mutate 🔒 ✓dry-run |
| `CustomerCustomizers` - Customer Customizers | mutate 🔒 ✓dry-run |
| `customerLabels` - Customer Labels | mutate 🔒 ✓dry-run |
| `customerManagerLinks` - Customer Manager Links | moveManagerLink 🔒 ✓dry-run, mutate 🔒 ✓dry-run |
| `customerNegativeCriteria` - Customer Negative Criteria | mutate 🔒 ✓dry-run |
| `customers` - Customers | checkLocalServicesEligibility, createCustomerClient 🔒 ✓dry-run, generateAdGroupThemes, generateAudienceCompositionInsights, generateAudienceDefinition, generateAudienceOverlapInsights, generateBenchmarksMetrics, generateCreatorInsights, generateInsightsFinderReport, generateKeywordForecastMetrics, generateKeywordHistoricalMetrics, generateKeywordIdeas *paged, generateReachForecast, generateShareablePreviews, generateSuggestedTargetingInsights, generateTargetingSuggestionMetrics, generateTrendingInsights, getIdentityVerification, listAccessibleCustomers, mutate 🔒 ✓dry-run, removeCampaignAutomaticallyCreatedAsset 🔒, searchAudienceInsightsAttributes, startIdentityVerification 🔒, suggestBrands, suggestKeywordThemes, suggestSmartCampaignAd, suggestSmartCampaignBudgetOptions, suggestTravelAssets, uploadCallConversions 🔒 ✓dry-run, uploadClickConversions 🔒 ✓dry-run, uploadConversionAdjustments 🔒 ✓dry-run, uploadUserData 🔒 |
| `customerSkAdNetworkConversionValueSchemas` - Customer SKAdNetwork Conversion Value Schemas | mutate 🔒 ✓dry-run |
| `customerUserAccesses` - Customer User Accesses | mutate 🔒 |
| `customerUserAccessInvitations` - Customer User Access Invitations | mutate 🔒 |
| `dataLinks` - Data Links | create 🔒, remove 🔒, update 🔒 |
| `incentives` - Incentives | applyIncentive 🔒, fetchIncentive |
| `invoices` - Invoices | list |
| `multiPartyAuthReview` - Multi-party Auth Review | resolve 🔒 |
| `paymentsAccounts` - Payments Accounts | list |
| `productLinkInvitations` - Product Link Invitations | create 🔒, remove 🔒, update 🔒 |
| `productLinks` - Product Links | create 🔒, remove 🔒 ✓dry-run |
| `userListCustomerTypes` - User List Customer Types | mutate 🔒 ✓dry-run |
### Campaigns, budgets & bidding

| Resource | Verbs |
| --- | --- |
| `biddingDataExclusions` - Bidding Data Exclusions | mutate 🔒 ✓dry-run |
| `biddingSeasonalityAdjustments` - Bidding Seasonality Adjustments | mutate 🔒 ✓dry-run |
| `biddingStrategies` - Bidding Strategies | mutate 🔒 ✓dry-run |
| `campaignAssets` - Campaign Assets | mutate 🔒 ✓dry-run |
| `campaignAssetSets` - Campaign Asset Sets | mutate 🔒 ✓dry-run |
| `campaignBidModifiers` - Campaign Bid Modifiers | mutate 🔒 ✓dry-run |
| `campaignBudgets` - Campaign Budgets | mutate 🔒 ✓dry-run |
| `campaignConversionGoals` - Campaign Conversion Goals | mutate 🔒 ✓dry-run |
| `campaignCriteria` - Campaign Criteria | mutate 🔒 ✓dry-run |
| `campaignCustomizers` - Campaign Customizers | mutate 🔒 ✓dry-run |
| `campaignDrafts` - Campaign Drafts | listAsyncErrors, mutate 🔒 ✓dry-run, promote 🔒 ✓dry-run |
| `campaignGroups` - Campaign Groups | mutate 🔒 ✓dry-run |
| `campaignLabels` - Campaign Labels | mutate 🔒 ✓dry-run |
| `campaigns` - Campaigns | enablePMaxBrandGuidelines 🔒, mutate 🔒 ✓dry-run |
| `campaignSharedSets` - Campaign Shared Sets | mutate 🔒 ✓dry-run |
| `experimentArms` - Experiment Arms | mutate 🔒 ✓dry-run |
| `experiments` - Experiments | endExperiment 🔒 ✓dry-run, graduateExperiment 🔒 ✓dry-run, listExperimentAsyncErrors, mutate 🔒 ✓dry-run, promoteExperiment 🔒 ✓dry-run, scheduleExperiment 🔒 ✓dry-run |
| `Goals` - Goals | mutate 🔒 ✓dry-run |
| `sharedCriteria` - Shared Criteria | mutate 🔒 ✓dry-run |
| `sharedSets` - Shared Sets | mutate 🔒 ✓dry-run |
### Ad groups & ads

| Resource | Verbs |
| --- | --- |
| `adGroupAdLabels` - Ad Group Ad Labels | mutate 🔒 ✓dry-run |
| `adGroupAds` - Ad Group Ads | mutate 🔒 ✓dry-run, removeAutomaticallyCreatedAssets 🔒 |
| `adGroupAssets` - Ad Group Assets | mutate 🔒 ✓dry-run |
| `adGroupAssetSets` - Ad Group Asset Sets | mutate 🔒 ✓dry-run |
| `adGroupBidModifiers` - Ad Group Bid Modifiers | mutate 🔒 ✓dry-run |
| `adGroupCriteria` - Ad Group Criteria | mutate 🔒 ✓dry-run |
| `AdGroupCriterionCustomizers` - Ad Group Criterion Customizers | mutate 🔒 ✓dry-run |
| `adGroupCriterionLabels` - Ad Group Criterion Labels | mutate 🔒 ✓dry-run |
| `adGroupCustomizers` - Ad Group Customizers | mutate 🔒 ✓dry-run |
| `adGroupLabels` - Ad Group Labels | mutate 🔒 ✓dry-run |
| `adGroups` - Ad Groups | mutate 🔒 ✓dry-run |
| `adParameters` - Ad Parameters | mutate 🔒 ✓dry-run |
### Assets & asset groups

| Resource | Verbs |
| --- | --- |
| `assetGenerations` - Asset Generations (AI text / image) | generateImages, generateText |
| `assetGroupAssets` - Asset Group Assets | mutate 🔒 ✓dry-run |
| `assetGroupListingGroupFilters` - Asset Group Listing Group Filters | mutate 🔒 ✓dry-run |
| `assetGroups` - Asset Groups | mutate 🔒 ✓dry-run |
| `assetGroupSignals` - Asset Group Signals | mutate 🔒 ✓dry-run |
| `assets` - Assets | mutate 🔒 ✓dry-run |
| `assetSetAssets` - Asset Set Assets | mutate 🔒 ✓dry-run |
| `assetSets` - Asset Sets | mutate 🔒 ✓dry-run |
| `youTubeVideoUploads` - YouTube Video Uploads | create 🔒 ⬆media, remove 🔒, update 🔒 |
### Audiences & user lists

| Resource | Verbs |
| --- | --- |
| `audiences` - Audiences | mutate 🔒 ✓dry-run |
| `customAudiences` - Custom Audiences | mutate 🔒 ✓dry-run |
| `customInterests` - Custom Interests | mutate 🔒 ✓dry-run |
| `remarketingActions` - Remarketing Actions | mutate 🔒 ✓dry-run |
| `userLists` - User Lists | mutate 🔒 ✓dry-run |
### Conversions & uploads

| Resource | Verbs |
| --- | --- |
| `conversionActions` - Conversion Actions | mutate 🔒 ✓dry-run |
| `conversionCustomVariables` - Conversion Custom Variables | mutate 🔒 ✓dry-run |
| `conversionValueRules` - Conversion Value Rules | mutate 🔒 ✓dry-run |
| `conversionValueRuleSets` - Conversion Value Rule Sets | mutate 🔒 ✓dry-run |
| `offlineUserDataJobs` - Offline User Data Jobs | addOperations 🔒 ✓dry-run, create 🔒 ✓dry-run, run 🔒 ✓dry-run |
### Automation (batch jobs, operations, recommendations)

| Resource | Verbs |
| --- | --- |
| `batchJobs` - Batch Jobs | addOperations 🔒, listResults, mutate 🔒, run 🔒 |
| `operations` - Long-running Operations | cancel 🔒, delete 🔒, get, list, wait |
| `recommendations` - Recommendations | apply 🔒, dismiss 🔒, generate 🔒 |
| `recommendationSubscriptions` - Recommendation Subscriptions | mutateRecommendationSubscription 🔒 ✓dry-run |
### Local Services

| Resource | Verbs |
| --- | --- |
| `localServices` - Local Services | appendLeadConversation 🔒 |
| `localServicesLeads` - Local Services Leads | provideLeadFeedback 🔒 |
### Reporting (GAQL)

| Resource | Verbs |
| --- | --- |
| `googleAds` - Google Ads Service (GAQL search / grouped mutate) | mutate 🔒 ✓dry-run, search ✓dry-run *paged, searchStream |
### Planning, keyword plans & benchmarks

| Resource | Verbs |
| --- | --- |
| `keywordPlanAdGroupKeywords` - Keyword Plan Ad Group Keywords | mutate 🔒 ✓dry-run |
| `keywordPlanAdGroups` - Keyword Plan Ad Groups | mutate 🔒 ✓dry-run |
| `keywordPlanCampaignKeywords` - Keyword Plan Campaign Keywords | mutate 🔒 ✓dry-run |
| `keywordPlanCampaigns` - Keyword Plan Campaigns | mutate 🔒 ✓dry-run |
| `keywordPlans` - Keyword Plans | mutate 🔒 ✓dry-run |
| `planning` - Planning & benchmarks (API root, no customer) | generateConversionRates, listBenchmarksAvailableDates, listBenchmarksLocations, listBenchmarksProducts, listBenchmarksSources, listPlannableLocations, listPlannableProducts, listPlannableUserInterests, listPlannableUserLists |
### Reference data & metadata

| Resource | Verbs |
| --- | --- |
| `audienceInsights` - Audience Insights | listInsightsEligibleDates |
| `geoTargetConstants` - Geo Target Constants | suggest |
| `googleAdsFields` - Google Ads Fields (queryable field metadata) | get, search *paged |
| `keywordThemeConstants` - Keyword Theme Constants | suggest |
### Other

| Resource | Verbs |
| --- | --- |
| `ads` - Ads | mutate 🔒 ✓dry-run |
| `customizerAttributes` - Customizer Attributes | mutate 🔒 ✓dry-run |
| `labels` - Labels | mutate 🔒 ✓dry-run |
| `reservations` - Reservations | bookCampaigns 🔒, quoteCampaigns |
| `smartCampaignSettings` - Smart Campaign Settings | generatePMaxDraftCampaign 🔒 ✓dry-run, getSmartCampaignStatus, mutate 🔒 ✓dry-run |
| `thirdPartyAppAnalyticsLinks` - Third-party App Analytics Links | regenerateShareableLinkId 🔒 |

🔒 requires `--confirm` · ✓dry-run accepts `--dry-run` (validateOnly) · *paged · ⬆media upload

## Method reference

| Resource | Verb | HTTP | Path | Request fields | Gating | Description |
| --- | --- | --- | --- | --- | --- | --- |
| `accountBudgetProposals` | `mutate` | POST | `customers/{customersId}/accountBudgetProposals:mutate` | `operation`:AccountBudgetProposalOperation `validateOnly`:boolean | --confirm / --dry-run | Creates, updates, or removes account budget proposals. |
| `accountLinks` | `create` | POST | `customers/{customersId}/accountLinks:create` | `accountLink`:AccountLink | --confirm | Creates an account link. |
| `accountLinks` | `mutate` | POST | `customers/{customersId}/accountLinks:mutate` | `validateOnly`:boolean `operation`:AccountLinkOperation `partialFailure`:boolean | --confirm / --dry-run | Creates or removes an account link. |
| `billingSetups` | `mutate` | POST | `customers/{customersId}/billingSetups:mutate` | `operation`:BillingSetupOperation | --confirm | Creates a billing setup, or cancels an existing billing setup. |
| `CampaignGoalConfigs` | `mutate` | POST | `customers/{customersId}/CampaignGoalConfigs:mutate` | `operations`:array<CampaignGoalConfigOperation> `validateOnly`:boolean `partialFailure`:boolean | --confirm / --dry-run | Create or update campaign goal configs. |
| `conversionGoalCampaignConfigs` | `mutate` | POST | `customers/{customersId}/conversionGoalCampaignConfigs:mutate` | `responseContentType`:string `validateOnly`:boolean `operations`:array<ConversionGoalCampaignConfigOperation> | --confirm / --dry-run | Creates, updates or removes conversion goal campaign config. |
| `customConversionGoals` | `mutate` | POST | `customers/{customersId}/customConversionGoals:mutate` | `validateOnly`:boolean `responseContentType`:string `operations`:array<CustomConversionGoalOperation> | --confirm / --dry-run | Creates, updates or removes custom conversion goals. |
| `customerAssets` | `mutate` | POST | `customers/{customersId}/customerAssets:mutate` | `operations`:array<CustomerAssetOperation> `validateOnly`:boolean `partialFailure`:boolean `responseContentType`:string | --confirm / --dry-run | Creates, updates, or removes customer assets. |
| `customerAssetSets` | `mutate` | POST | `customers/{customersId}/customerAssetSets:mutate` | `responseContentType`:string `operations`:array<CustomerAssetSetOperation> `validateOnly`:boolean `partialFailure`:boolean | --confirm / --dry-run | Creates, or removes customer asset sets. |
| `customerBudgetNetworkSettings` | `mutate` | POST | `customers/{customersId}/customerBudgetNetworkSettings:mutate` | `validateOnly`:boolean `responseContentType`:string `operation`:CustomerBudgetNetworkSettingOperation | --confirm / --dry-run | Creates or updates the customer budget network setting. |
| `customerClientLinks` | `mutate` | POST | `customers/{customersId}/customerClientLinks:mutate` | `validateOnly`:boolean `operation`:CustomerClientLinkOperation | --confirm / --dry-run | Creates or updates a customer client link. |
| `customerConversionGoals` | `mutate` | POST | `customers/{customersId}/customerConversionGoals:mutate` | `operations`:array<CustomerConversionGoalOperation> `validateOnly`:boolean | --confirm / --dry-run | Creates, updates or removes customer conversion goals. |
| `CustomerCustomizers` | `mutate` | POST | `customers/{customersId}/CustomerCustomizers:mutate` | `partialFailure`:boolean `validateOnly`:boolean `responseContentType`:string `operations`:array<CustomerCustomizerOperation> | --confirm / --dry-run | Creates, updates or removes customer customizers. |
| `customerLabels` | `mutate` | POST | `customers/{customersId}/customerLabels:mutate` | `operations`:array<CustomerLabelOperation> `partialFailure`:boolean `validateOnly`:boolean | --confirm / --dry-run | Creates and removes customer-label relationships. |
| `customerManagerLinks` | `moveManagerLink` | POST | `customers/{customersId}/customerManagerLinks:moveManagerLink` | `validateOnly`:boolean `previousCustomerManagerLink`:string `newManager`:string | --confirm / --dry-run | Moves a client customer to a new manager customer. |
| `customerManagerLinks` | `mutate` | POST | `customers/{customersId}/customerManagerLinks:mutate` | `operations`:array<CustomerManagerLinkOperation> `validateOnly`:boolean | --confirm / --dry-run | Updates customer manager links. |
| `customerNegativeCriteria` | `mutate` | POST | `customers/{customersId}/customerNegativeCriteria:mutate` | `operations`:array<CustomerNegativeCriterionOperation> `responseContentType`:string `partialFailure`:boolean `validateOnly`:boolean | --confirm / --dry-run | Creates or removes criteria. |
| `customers` | `checkLocalServicesEligibility` | POST | `customers/{customersId}:checkLocalServicesEligibility` | `listingId`:string | none | Returns the Local Services eligibility status and valid categories for a given Customer and GBP Listing ID. |
| `customers` | `createCustomerClient` | POST | `customers/{customersId}:createCustomerClient` | `accessRole`:string `validateOnly`:boolean `customerClient`:Customer `emailAddress`:string | --confirm / --dry-run | Creates a new client under manager. |
| `customers` | `generateAdGroupThemes` | POST | `customers/{customersId}:generateAdGroupThemes` | `adGroups`:array<string> `keywords`:array<string> | none | Returns a list of suggested AdGroups and suggested modifications (text, match type) for the given keywords. |
| `customers` | `generateAudienceCompositionInsights` | POST | `customers/{customersId}:generateAudienceCompositionInsights` | `audience`:InsightsAudience `dataMonth`:string `baselineAudience`:InsightsAudience `customerInsightsGroup`:string `dimensions`:array<string> `insightsApplicationInfo`:AdditionalApplicationInfo | none | Returns a collection of attributes that are represented in an audience of interest, with metrics that compare each attribute's share of the audience with its share of a baseline audience. |
| `customers` | `generateAudienceDefinition` | POST | `customers/{customersId}:generateAudienceDefinition` | `insightsApplicationInfo`:AdditionalApplicationInfo `audienceDescription`:InsightsAudienceDescription `customerInsightsGroup`:string | none | Returns a collection of audience attributes using generative AI based on the provided audience description. |
| `customers` | `generateAudienceOverlapInsights` | POST | `customers/{customersId}:generateAudienceOverlapInsights` | `customerInsightsGroup`:string `insightsApplicationInfo`:AdditionalApplicationInfo `primaryAttribute`:AudienceInsightsAttribute `countryLocation`:LocationInfo `dimensions`:array<string> | none | Returns a collection of audience attributes along with estimates of the overlap between their potential YouTube reach and that of a given input attribute. |
| `customers` | `generateBenchmarksMetrics` | POST | `customers/{customersId}:generateBenchmarksMetrics` | `location`:LocationInfo `benchmarksSource`:BenchmarksSource `categoryFilter`:CategoryFilter `breakdownDefinition`:BreakdownDefinition `supplementalData`:array<string> `dateRange`:DateRange `productFilter`:ProductFilter `applicationInfo`:AdditionalApplicationInfo `customerBenchmarksGroup`:string `currencyCode`:string | none | Returns YouTube advertisement metrics for the given client against industry benchmarks. |
| `customers` | `generateCreatorInsights` | POST | `customers/{customersId}:generateCreatorInsights` | `countryLocations`:array<LocationInfo> `subCountryLocations`:array<LocationInfo> `searchTopics`:SearchTopics `insightsApplicationInfo`:AdditionalApplicationInfo `searchChannels`:GoogleAdsGoogleadsV26Services_GenerateCreatorInsightsRequest_YouTubeChannels `supplementalData`:array<string> `customerInsightsGroup`:string `searchAttributes`:GoogleAdsGoogleadsV26Services_GenerateCreatorInsightsRequest_SearchAttributes | none | Returns insights for a collection of YouTube Creators and Channels. |
| `customers` | `generateInsightsFinderReport` | POST | `customers/{customersId}:generateInsightsFinderReport` | `customerInsightsGroup`:string `insightsApplicationInfo`:AdditionalApplicationInfo `baselineAudience`:InsightsAudience `specificAudience`:InsightsAudience | none | Creates a saved report that can be viewed in the Insights Finder tool. |
| `customers` | `generateKeywordForecastMetrics` | POST | `customers/{customersId}:generateKeywordForecastMetrics` | `forecastPeriod`:DateRange `currencyCode`:string `campaign`:CampaignToForecast | none | Returns metrics (such as impressions, clicks, total cost) of a keyword forecast for the given campaign. |
| `customers` | `generateKeywordHistoricalMetrics` | POST | `customers/{customersId}:generateKeywordHistoricalMetrics` | `historicalMetricsOptions`:HistoricalMetricsOptions `keywords`:array<string> `includeAdultKeywords`:boolean `geoTargetConstants`:array<string> `keywordPlanNetwork`:string `language`:string `aggregateMetrics`:KeywordPlanAggregateMetrics | none | Returns a list of keyword historical metrics. |
| `customers` | `generateKeywordIdeas` | POST | `customers/{customersId}:generateKeywordIdeas` | `language`:string `pageToken`:string `keywordAndUrlSeed`:KeywordAndUrlSeed `pageSize`:integer `aggregateMetrics`:KeywordPlanAggregateMetrics `geoTargetConstants`:array<string> `siteSeed`:SiteSeed `urlSeed`:UrlSeed `keywordPlanNetwork`:string `keywordAnnotation`:array<string> `historicalMetricsOptions`:HistoricalMetricsOptions `keywordSeed`:KeywordSeed `includeAdultKeywords`:boolean | none | Returns a list of keyword ideas. |
| `customers` | `generateReachForecast` | POST | `customers/{customersId}:generateReachForecast` | `cookieFrequencyCapSetting`:FrequencyCap `targeting`:Targeting `minEffectiveFrequency`:integer `reachApplicationInfo`:AdditionalApplicationInfo `campaignDuration`:CampaignDuration `currencyCode`:string `customerReachGroup`:string `plannedProducts`:array<PlannedProduct> `effectiveFrequencyLimit`:EffectiveFrequencyLimit `forecastMetricOptions`:ForecastMetricOptions | none | Generates a reach forecast for a given targeting / product mix. |
| `customers` | `generateShareablePreviews` | POST | `customers/{customersId}:generateShareablePreviews` | `operation`:GenerateShareablePreviewsOperation | none | Returns the requested Shareable Preview. |
| `customers` | `generateSuggestedTargetingInsights` | POST | `customers/{customersId}:generateSuggestedTargetingInsights` | `audienceDefinition`:InsightsAudienceDefinition `audienceDescription`:InsightsAudienceDescription `insightsApplicationInfo`:AdditionalApplicationInfo `customerInsightsGroup`:string | none | Returns a collection of targeting insights (e.g. |
| `customers` | `generateTargetingSuggestionMetrics` | POST | `customers/{customersId}:generateTargetingSuggestionMetrics` | `customerInsightsGroup`:string `insightsApplicationInfo`:AdditionalApplicationInfo `audiences`:array<InsightsAudience> | none | Returns potential reach metrics for targetable audiences. |
| `customers` | `generateTrendingInsights` | POST | `customers/{customersId}:generateTrendingInsights` | `subCountryLocations`:array<LocationInfo> `supplementalData`:array<string> `searchAudience`:SearchAudience `countryLocation`:LocationInfo `searchTopics`:SearchTopics `customerInsightsGroup`:string `insightsApplicationInfo`:AdditionalApplicationInfo | none | Returns insights for trending content on YouTube. |
| `customers` | `getIdentityVerification` | GET | `customers/{customersId}/getIdentityVerification` | - | none | Returns Identity Verification information. |
| `customers` | `listAccessibleCustomers` | GET | `customers:listAccessibleCustomers` | - | none | Returns resource names of customers directly accessible by the user authenticating the call. |
| `customers` | `mutate` | POST | `customers/{customersId}:mutate` | `responseContentType`:string `validateOnly`:boolean `operation`:CustomerOperation | --confirm / --dry-run | Updates a customer. |
| `customers` | `removeCampaignAutomaticallyCreatedAsset` | POST | `customers/{customersId}:removeCampaignAutomaticallyCreatedAsset` | `operations`:array<RemoveCampaignAutomaticallyCreatedAssetOperation> `partialFailure`:boolean | --confirm | Removes text customization (formerly automatically created assets) from a campaign. |
| `customers` | `searchAudienceInsightsAttributes` | POST | `customers/{customersId}:searchAudienceInsightsAttributes` | `knowledgeGraphEntitySearchOptions`:KnowledgeGraphEntitySearchOptions `youtubeReachLocation`:LocationInfo `dimensions`:array<string> `queryText`:string `locationCountryFilters`:array<LocationInfo> `insightsApplicationInfo`:AdditionalApplicationInfo `customerInsightsGroup`:string | none | Searches for audience attributes that can be used to generate insights. |
| `customers` | `startIdentityVerification` | POST | `customers/{customersId}:startIdentityVerification` | `verificationProgram`:string | --confirm | Starts Identity Verification for a given verification program type. |
| `customers` | `suggestBrands` | POST | `customers/{customersId}:suggestBrands` | `brandPrefix`:string `selectedBrands`:array<string> | none | Rpc to return a list of matching brands based on a prefix for this customer. |
| `customers` | `suggestKeywordThemes` | POST | `customers/{customersId}:suggestKeywordThemes` | `suggestionInfo`:SmartCampaignSuggestionInfo | none | Suggests keyword themes to advertise on. |
| `customers` | `suggestSmartCampaignAd` | POST | `customers/{customersId}:suggestSmartCampaignAd` | `suggestionInfo`:SmartCampaignSuggestionInfo | none | Suggests a Smart campaign ad compatible with the Ad family of resources, based on data points such as targeting and the business to advertise. |
| `customers` | `suggestSmartCampaignBudgetOptions` | POST | `customers/{customersId}:suggestSmartCampaignBudgetOptions` | `campaign`:string `suggestionInfo`:SmartCampaignSuggestionInfo | none | Returns BudgetOption suggestions. |
| `customers` | `suggestTravelAssets` | POST | `customers/{customersId}:suggestTravelAssets` | `placeIds`:array<string> `languageOption`:string | none | Returns Travel Asset suggestions. |
| `customers` | `uploadCallConversions` | POST | `customers/{customersId}:uploadCallConversions` | `partialFailure`:boolean `validateOnly`:boolean `conversions`:array<CallConversion> | --confirm / --dry-run | Processes the given call conversions. |
| `customers` | `uploadClickConversions` | POST | `customers/{customersId}:uploadClickConversions` | `conversions`:array<ClickConversion> `partialFailure`:boolean `validateOnly`:boolean `jobId`:integer | --confirm / --dry-run | Processes the given click conversions. |
| `customers` | `uploadConversionAdjustments` | POST | `customers/{customersId}:uploadConversionAdjustments` | `conversionAdjustments`:array<ConversionAdjustment> `jobId`:integer `validateOnly`:boolean `partialFailure`:boolean | --confirm / --dry-run | Processes the given conversion adjustments. |
| `customers` | `uploadUserData` | POST | `customers/{customersId}:uploadUserData` | `operations`:array<UserDataOperation> `customerMatchUserListMetadata`:CustomerMatchUserListMetadata | --confirm | Uploads the given user data. |
| `customerSkAdNetworkConversionValueSchemas` | `mutate` | POST | `customers/{customersId}/customerSkAdNetworkConversionValueSchemas:mutate` | `validateOnly`:boolean `operation`:CustomerSkAdNetworkConversionValueSchemaOperation `enableWarnings`:boolean | --confirm / --dry-run | Creates or updates the CustomerSkAdNetworkConversionValueSchema. |
| `customerUserAccesses` | `mutate` | POST | `customers/{customersId}/customerUserAccesses:mutate` | `operation`:CustomerUserAccessOperation | --confirm | Updates, removes permission of a user on a given customer. |
| `customerUserAccessInvitations` | `mutate` | POST | `customers/{customersId}/customerUserAccessInvitations:mutate` | `operation`:CustomerUserAccessInvitationOperation | --confirm | Creates or removes an access invitation. |
| `dataLinks` | `create` | POST | `customers/{customersId}/dataLinks:create` | `dataLink`:DataLink | --confirm | Creates a data link. |
| `dataLinks` | `remove` | POST | `customers/{customersId}/dataLinks:remove` | `resourceName`:string | --confirm | Remove a data link. |
| `dataLinks` | `update` | POST | `customers/{customersId}/dataLinks:update` | `resourceName`:string `dataLinkStatus`:string | --confirm | Update a data link. |
| `incentives` | `applyIncentive` | POST | `customers/{customersId}/incentives/{incentivesId}:applyIncentive` | `countryCode`:string | --confirm | Applies the incentive for the ads customer. |
| `incentives` | `fetchIncentive` | GET | `incentives:fetchIncentive` | - | none | Returns incentives for a given user. |
| `invoices` | `list` | GET | `customers/{customersId}/invoices` | - | none | Returns all invoices associated with a billing setup, for a given month. |
| `multiPartyAuthReview` | `resolve` | POST | `customers/{customersId}/multiPartyAuthReview:resolve` | `operations`:array<ResolveMultiPartyAuthReviewOperation> | --confirm | Resolves the status of a Multi-Party Authorization review. |
| `paymentsAccounts` | `list` | GET | `customers/{customersId}/paymentsAccounts` | - | none | Returns all payments accounts associated with all managers between the login customer ID and specified serving customer in the hierarchy, inclusive. |
| `productLinkInvitations` | `create` | POST | `customers/{customersId}/productLinkInvitations:create` | `productLinkInvitation`:ProductLinkInvitation | --confirm | Creates a product link invitation. |
| `productLinkInvitations` | `remove` | POST | `customers/{customersId}/productLinkInvitations:remove` | `resourceName`:string | --confirm | Remove a product link invitation. |
| `productLinkInvitations` | `update` | POST | `customers/{customersId}/productLinkInvitations:update` | `productLinkInvitationStatus`:string `resourceName`:string | --confirm | Update a product link invitation. |
| `productLinks` | `create` | POST | `customers/{customersId}/productLinks:create` | `productLink`:ProductLink | --confirm | Creates a product link. |
| `productLinks` | `remove` | POST | `customers/{customersId}/productLinks:remove` | `validateOnly`:boolean `resourceName`:string | --confirm / --dry-run | Removes a product link. |
| `userListCustomerTypes` | `mutate` | POST | `customers/{customersId}/userListCustomerTypes:mutate` | `partialFailure`:boolean `operations`:array<UserListCustomerTypeOperation> `validateOnly`:boolean | --confirm / --dry-run | Attach or remove user list customer types. |
| `biddingDataExclusions` | `mutate` | POST | `customers/{customersId}/biddingDataExclusions:mutate` | `validateOnly`:boolean `operations`:array<BiddingDataExclusionOperation> `partialFailure`:boolean `responseContentType`:string | --confirm / --dry-run | Creates, updates, or removes data exclusions. |
| `biddingSeasonalityAdjustments` | `mutate` | POST | `customers/{customersId}/biddingSeasonalityAdjustments:mutate` | `partialFailure`:boolean `validateOnly`:boolean `operations`:array<BiddingSeasonalityAdjustmentOperation> `responseContentType`:string | --confirm / --dry-run | Creates, updates, or removes seasonality adjustments. |
| `biddingStrategies` | `mutate` | POST | `customers/{customersId}/biddingStrategies:mutate` | `responseContentType`:string `operations`:array<BiddingStrategyOperation> `partialFailure`:boolean `validateOnly`:boolean | --confirm / --dry-run | Creates, updates, or removes bidding strategies. |
| `campaignAssets` | `mutate` | POST | `customers/{customersId}/campaignAssets:mutate` | `responseContentType`:string `partialFailure`:boolean `operations`:array<CampaignAssetOperation> `validateOnly`:boolean | --confirm / --dry-run | Creates, updates, or removes campaign assets. |
| `campaignAssetSets` | `mutate` | POST | `customers/{customersId}/campaignAssetSets:mutate` | `validateOnly`:boolean `partialFailure`:boolean `operations`:array<CampaignAssetSetOperation> `responseContentType`:string | --confirm / --dry-run | Creates, updates or removes campaign asset sets. |
| `campaignBidModifiers` | `mutate` | POST | `customers/{customersId}/campaignBidModifiers:mutate` | `validateOnly`:boolean `operations`:array<CampaignBidModifierOperation> `responseContentType`:string `partialFailure`:boolean | --confirm / --dry-run | Creates, updates, or removes campaign bid modifiers. |
| `campaignBudgets` | `mutate` | POST | `customers/{customersId}/campaignBudgets:mutate` | `operations`:array<CampaignBudgetOperation> `partialFailure`:boolean `responseContentType`:string `validateOnly`:boolean | --confirm / --dry-run | Creates, updates, or removes campaign budgets. |
| `campaignConversionGoals` | `mutate` | POST | `customers/{customersId}/campaignConversionGoals:mutate` | `validateOnly`:boolean `operations`:array<CampaignConversionGoalOperation> | --confirm / --dry-run | Creates, updates or removes campaign conversion goals. |
| `campaignCriteria` | `mutate` | POST | `customers/{customersId}/campaignCriteria:mutate` | `responseContentType`:string `operations`:array<CampaignCriterionOperation> `partialFailure`:boolean `validateOnly`:boolean | --confirm / --dry-run | Creates, updates, or removes criteria. |
| `campaignCustomizers` | `mutate` | POST | `customers/{customersId}/campaignCustomizers:mutate` | `validateOnly`:boolean `responseContentType`:string `partialFailure`:boolean `operations`:array<CampaignCustomizerOperation> | --confirm / --dry-run | Creates, updates or removes campaign customizers. |
| `campaignDrafts` | `listAsyncErrors` | GET | `customers/{customersId}/campaignDrafts/{campaignDraftsId}:listAsyncErrors` | - | none | Returns all errors that occurred during CampaignDraft promote. |
| `campaignDrafts` | `mutate` | POST | `customers/{customersId}/campaignDrafts:mutate` | `operations`:array<CampaignDraftOperation> `validateOnly`:boolean `partialFailure`:boolean `responseContentType`:string | --confirm / --dry-run | Creates, updates, or removes campaign drafts. |
| `campaignDrafts` | `promote` | POST | `customers/{customersId}/campaignDrafts/{campaignDraftsId}:promote` | `validateOnly`:boolean | --confirm / --dry-run | Promotes the changes in a draft back to the base campaign. |
| `campaignGroups` | `mutate` | POST | `customers/{customersId}/campaignGroups:mutate` | `partialFailure`:boolean `operations`:array<CampaignGroupOperation> `responseContentType`:string `validateOnly`:boolean | --confirm / --dry-run | Creates, updates, or removes campaign groups. |
| `campaignLabels` | `mutate` | POST | `customers/{customersId}/campaignLabels:mutate` | `validateOnly`:boolean `operations`:array<CampaignLabelOperation> `partialFailure`:boolean | --confirm / --dry-run | Creates and removes campaign-label relationships. |
| `campaigns` | `enablePMaxBrandGuidelines` | POST | `customers/{customersId}/campaigns:enablePMaxBrandGuidelines` | `operations`:array<EnableOperation> | --confirm | Enables Brand Guidelines for Performance Max campaigns. |
| `campaigns` | `mutate` | POST | `customers/{customersId}/campaigns:mutate` | `validateOnly`:boolean `partialFailure`:boolean `operations`:array<CampaignOperation> `responseContentType`:string | --confirm / --dry-run | Creates, updates, or removes campaigns. |
| `campaignSharedSets` | `mutate` | POST | `customers/{customersId}/campaignSharedSets:mutate` | `partialFailure`:boolean `validateOnly`:boolean `responseContentType`:string `operations`:array<CampaignSharedSetOperation> | --confirm / --dry-run | Creates or removes campaign shared sets. |
| `experimentArms` | `mutate` | POST | `customers/{customersId}/experimentArms:mutate` | `validateOnly`:boolean `partialFailure`:boolean `responseContentType`:string `operations`:array<ExperimentArmOperation> | --confirm / --dry-run | Creates, updates, or removes experiment arms. |
| `experiments` | `endExperiment` | POST | `customers/{customersId}/experiments/{experimentsId}:endExperiment` | `validateOnly`:boolean | --confirm / --dry-run | Immediately ends an experiment, changing the experiment's scheduled end date and without waiting for end of day. |
| `experiments` | `graduateExperiment` | POST | `customers/{customersId}/experiments/{experimentsId}:graduateExperiment` | `validateOnly`:boolean `campaignBudgetMappings`:array<CampaignBudgetMapping> | --confirm / --dry-run | Graduates an experiment to a full campaign. |
| `experiments` | `listExperimentAsyncErrors` | GET | `customers/{customersId}/experiments/{experimentsId}:listExperimentAsyncErrors` | - | none | Returns all errors that occurred during the last Experiment update (either scheduling or promotion). |
| `experiments` | `mutate` | POST | `customers/{customersId}/experiments:mutate` | `partialFailure`:boolean `operations`:array<ExperimentOperation> `validateOnly`:boolean | --confirm / --dry-run | Creates, updates, or removes experiments. |
| `experiments` | `promoteExperiment` | POST | `customers/{customersId}/experiments/{experimentsId}:promoteExperiment` | `validateOnly`:boolean | --confirm / --dry-run | Promotes the trial campaign thus applying changes in the trial campaign to the base campaign. |
| `experiments` | `scheduleExperiment` | POST | `customers/{customersId}/experiments/{experimentsId}:scheduleExperiment` | `validateOnly`:boolean | --confirm / --dry-run | Schedule an experiment. |
| `Goals` | `mutate` | POST | `customers/{customersId}/Goals:mutate` | `validateOnly`:boolean `partialFailure`:boolean `operations`:array<GoalOperation> | --confirm / --dry-run | Create or update goals. |
| `sharedCriteria` | `mutate` | POST | `customers/{customersId}/sharedCriteria:mutate` | `operations`:array<SharedCriterionOperation> `validateOnly`:boolean `responseContentType`:string `partialFailure`:boolean | --confirm / --dry-run | Creates or removes shared criteria. |
| `sharedSets` | `mutate` | POST | `customers/{customersId}/sharedSets:mutate` | `responseContentType`:string `operations`:array<SharedSetOperation> `validateOnly`:boolean `partialFailure`:boolean | --confirm / --dry-run | Creates, updates, or removes shared sets. |
| `adGroupAdLabels` | `mutate` | POST | `customers/{customersId}/adGroupAdLabels:mutate` | `validateOnly`:boolean `operations`:array<AdGroupAdLabelOperation> `partialFailure`:boolean | --confirm / --dry-run | Creates and removes ad group ad labels. |
| `adGroupAds` | `mutate` | POST | `customers/{customersId}/adGroupAds:mutate` | `responseContentType`:string `partialFailure`:boolean `validateOnly`:boolean `operations`:array<AdGroupAdOperation> | --confirm / --dry-run | Creates, updates, or removes ads. |
| `adGroupAds` | `removeAutomaticallyCreatedAssets` | POST | `customers/{customersId}/adGroupAds/{adGroupAdsId}:removeAutomaticallyCreatedAssets` | `assetsWithFieldType`:array<AssetsWithFieldType> | --confirm | Remove text customization (formerly automatically created assets) from an ad. |
| `adGroupAssets` | `mutate` | POST | `customers/{customersId}/adGroupAssets:mutate` | `partialFailure`:boolean `responseContentType`:string `validateOnly`:boolean `operations`:array<AdGroupAssetOperation> | --confirm / --dry-run | Creates, updates, or removes ad group assets. |
| `adGroupAssetSets` | `mutate` | POST | `customers/{customersId}/adGroupAssetSets:mutate` | `validateOnly`:boolean `responseContentType`:string `partialFailure`:boolean `operations`:array<AdGroupAssetSetOperation> | --confirm / --dry-run | Creates, or removes ad group asset sets. |
| `adGroupBidModifiers` | `mutate` | POST | `customers/{customersId}/adGroupBidModifiers:mutate` | `responseContentType`:string `validateOnly`:boolean `operations`:array<AdGroupBidModifierOperation> `partialFailure`:boolean | --confirm / --dry-run | Creates, updates, or removes ad group bid modifiers. |
| `adGroupCriteria` | `mutate` | POST | `customers/{customersId}/adGroupCriteria:mutate` | `partialFailure`:boolean `validateOnly`:boolean `responseContentType`:string `operations`:array<AdGroupCriterionOperation> | --confirm / --dry-run | Creates, updates, or removes criteria. |
| `AdGroupCriterionCustomizers` | `mutate` | POST | `customers/{customersId}/AdGroupCriterionCustomizers:mutate` | `validateOnly`:boolean `partialFailure`:boolean `responseContentType`:string `operations`:array<AdGroupCriterionCustomizerOperation> | --confirm / --dry-run | Creates, updates or removes ad group criterion customizers. |
| `adGroupCriterionLabels` | `mutate` | POST | `customers/{customersId}/adGroupCriterionLabels:mutate` | `partialFailure`:boolean `validateOnly`:boolean `operations`:array<AdGroupCriterionLabelOperation> | --confirm / --dry-run | Creates and removes ad group criterion labels. |
| `adGroupCustomizers` | `mutate` | POST | `customers/{customersId}/adGroupCustomizers:mutate` | `operations`:array<AdGroupCustomizerOperation> `partialFailure`:boolean `responseContentType`:string `validateOnly`:boolean | --confirm / --dry-run | Creates, updates or removes ad group customizers. |
| `adGroupLabels` | `mutate` | POST | `customers/{customersId}/adGroupLabels:mutate` | `operations`:array<AdGroupLabelOperation> `validateOnly`:boolean `partialFailure`:boolean | --confirm / --dry-run | Creates and removes ad group labels. |
| `adGroups` | `mutate` | POST | `customers/{customersId}/adGroups:mutate` | `operations`:array<AdGroupOperation> `responseContentType`:string `validateOnly`:boolean `partialFailure`:boolean | --confirm / --dry-run | Creates, updates, or removes ad groups. |
| `adParameters` | `mutate` | POST | `customers/{customersId}/adParameters:mutate` | `responseContentType`:string `validateOnly`:boolean `operations`:array<AdParameterOperation> `partialFailure`:boolean | --confirm / --dry-run | Creates, updates, or removes ad parameters. |
| `assetGenerations` | `generateImages` | POST | `customers/{customersId}/assetGenerations:generateImages` | `finalUrlGeneration`:FinalUrlImageGenerationInput `freeformGeneration`:FreeformImageGenerationInput `advertisingChannelType`:string `assetFieldTypes`:array<string> `productRecontextGeneration`:ProductRecontextGenerationImageInput | none | Uses generative AI to generate images that can be used as assets in a campaign. |
| `assetGenerations` | `generateText` | POST | `customers/{customersId}/assetGenerations:generateText` | `keywords`:array<string> `freeformPrompt`:string `existingGenerationContext`:AssetGenerationExistingContext `assetFieldTypes`:array<string> `finalUrl`:string `advertisingChannelType`:string | none | Uses generative AI to generate text that can be used as assets in a campaign. |
| `assetGroupAssets` | `mutate` | POST | `customers/{customersId}/assetGroupAssets:mutate` | `validateOnly`:boolean `operations`:array<AssetGroupAssetOperation> `partialFailure`:boolean | --confirm / --dry-run | Creates, updates or removes asset group assets. |
| `assetGroupListingGroupFilters` | `mutate` | POST | `customers/{customersId}/assetGroupListingGroupFilters:mutate` | `responseContentType`:string `operations`:array<AssetGroupListingGroupFilterOperation> `validateOnly`:boolean | --confirm / --dry-run | Creates, updates or removes asset group listing group filters. |
| `assetGroups` | `mutate` | POST | `customers/{customersId}/assetGroups:mutate` | `validateOnly`:boolean `operations`:array<AssetGroupOperation> | --confirm / --dry-run | Creates, updates or removes asset groups. |
| `assetGroupSignals` | `mutate` | POST | `customers/{customersId}/assetGroupSignals:mutate` | `partialFailure`:boolean `responseContentType`:string `operations`:array<AssetGroupSignalOperation> `validateOnly`:boolean | --confirm / --dry-run | Creates or removes asset group signals. |
| `assets` | `mutate` | POST | `customers/{customersId}/assets:mutate` | `operations`:array<AssetOperation> `validateOnly`:boolean `responseContentType`:string `partialFailure`:boolean | --confirm / --dry-run | Creates assets. |
| `assetSetAssets` | `mutate` | POST | `customers/{customersId}/assetSetAssets:mutate` | `validateOnly`:boolean `partialFailure`:boolean `operations`:array<AssetSetAssetOperation> `responseContentType`:string | --confirm / --dry-run | Creates, updates or removes asset set assets. |
| `assetSets` | `mutate` | POST | `customers/{customersId}/assetSets:mutate` | `operations`:array<AssetSetOperation> `partialFailure`:boolean `responseContentType`:string `validateOnly`:boolean | --confirm / --dry-run | Creates, updates or removes asset sets. |
| `youTubeVideoUploads` | `create` | POST | `customers/{customersId}/youTubeVideoUploads:create` | `youTubeVideoUpload`:YouTubeVideoUpload | --confirm | Uploads a video to Google-managed or advertiser owned (brand) YouTube channel. |
| `youTubeVideoUploads` | `remove` | POST | `customers/{customersId}/youTubeVideoUploads:remove` | `resourceNames`:array<string> | --confirm | Removes YouTube videos uploaded using this API. |
| `youTubeVideoUploads` | `update` | POST | `customers/{customersId}/youTubeVideoUploads:update` | `youTubeVideoUpload`:YouTubeVideoUpload `updateMask`:string | --confirm | Updates YouTube video's metadata, but only for videos uploaded using this API. |
| `audiences` | `mutate` | POST | `customers/{customersId}/audiences:mutate` | `responseContentType`:string `partialFailure`:boolean `validateOnly`:boolean `operations`:array<AudienceOperation> | --confirm / --dry-run | Creates audiences. |
| `customAudiences` | `mutate` | POST | `customers/{customersId}/customAudiences:mutate` | `operations`:array<CustomAudienceOperation> `validateOnly`:boolean | --confirm / --dry-run | Creates or updates custom audiences. |
| `customInterests` | `mutate` | POST | `customers/{customersId}/customInterests:mutate` | `validateOnly`:boolean `operations`:array<CustomInterestOperation> | --confirm / --dry-run | Creates or updates custom interests. |
| `remarketingActions` | `mutate` | POST | `customers/{customersId}/remarketingActions:mutate` | `partialFailure`:boolean `validateOnly`:boolean `operations`:array<RemarketingActionOperation> | --confirm / --dry-run | Creates or updates remarketing actions. |
| `userLists` | `mutate` | POST | `customers/{customersId}/userLists:mutate` | `validateOnly`:boolean `operations`:array<UserListOperation> `partialFailure`:boolean | --confirm / --dry-run | Creates or updates user lists. |
| `conversionActions` | `mutate` | POST | `customers/{customersId}/conversionActions:mutate` | `responseContentType`:string `validateOnly`:boolean `operations`:array<ConversionActionOperation> `partialFailure`:boolean | --confirm / --dry-run | Creates, updates or removes conversion actions. |
| `conversionCustomVariables` | `mutate` | POST | `customers/{customersId}/conversionCustomVariables:mutate` | `operations`:array<ConversionCustomVariableOperation> `validateOnly`:boolean `responseContentType`:string `partialFailure`:boolean | --confirm / --dry-run | Creates or updates conversion custom variables. |
| `conversionValueRules` | `mutate` | POST | `customers/{customersId}/conversionValueRules:mutate` | `partialFailure`:boolean `validateOnly`:boolean `operations`:array<ConversionValueRuleOperation> `responseContentType`:string | --confirm / --dry-run | Creates, updates, or removes conversion value rules. |
| `conversionValueRuleSets` | `mutate` | POST | `customers/{customersId}/conversionValueRuleSets:mutate` | `operations`:array<ConversionValueRuleSetOperation> `validateOnly`:boolean `responseContentType`:string `partialFailure`:boolean | --confirm / --dry-run | Creates, updates or removes conversion value rule sets. |
| `offlineUserDataJobs` | `addOperations` | POST | `customers/{customersId}/offlineUserDataJobs/{offlineUserDataJobsId}:addOperations` | `enablePartialFailure`:boolean `validateOnly`:boolean `enableWarnings`:boolean `operations`:array<OfflineUserDataJobOperation> | --confirm / --dry-run | Adds operations to the offline user data job. |
| `offlineUserDataJobs` | `create` | POST | `customers/{customersId}/offlineUserDataJobs:create` | `enableMatchRateRangePreview`:boolean `job`:OfflineUserDataJob `validateOnly`:boolean | --confirm / --dry-run | Creates an offline user data job. |
| `offlineUserDataJobs` | `run` | POST | `customers/{customersId}/offlineUserDataJobs/{offlineUserDataJobsId}:run` | `validateOnly`:boolean | --confirm / --dry-run | Runs the offline user data job. |
| `batchJobs` | `addOperations` | POST | `customers/{customersId}/batchJobs/{batchJobsId}:addOperations` | `sequenceToken`:string `mutateOperations`:array<MutateOperation> | --confirm | Add operations to the batch job. |
| `batchJobs` | `listResults` | GET | `customers/{customersId}/batchJobs/{batchJobsId}:listResults` | - | none | Returns the results of the batch job. |
| `batchJobs` | `mutate` | POST | `customers/{customersId}/batchJobs:mutate` | `operation`:BatchJobOperation | --confirm | Mutates a batch job. |
| `batchJobs` | `run` | POST | `customers/{customersId}/batchJobs/{batchJobsId}:run` | - | --confirm | Runs the batch job. |
| `operations` | `cancel` | POST | `customers/{customersId}/operations/{operationsId}:cancel` | - | --confirm | Starts asynchronous cancellation on a long-running operation. |
| `operations` | `delete` | DELETE | `customers/{customersId}/operations/{operationsId}` | - | --confirm | Deletes a long-running operation. |
| `operations` | `get` | GET | `customers/{customersId}/operations/{operationsId}` | - | none | Gets the latest state of a long-running operation. |
| `operations` | `list` | GET | `customers/{customersId}/operations` | - | none | Lists operations that match the specified filter in the request. |
| `operations` | `wait` | POST | `customers/{customersId}/operations/{operationsId}:wait` | `timeout`:string | none | Waits until the specified long-running operation is done or reaches at most a specified timeout, returning the latest state. |
| `recommendations` | `apply` | POST | `customers/{customersId}/recommendations:apply` | `operations`:array<ApplyRecommendationOperation> `partialFailure`:boolean | --confirm | Applies given recommendations with corresponding apply parameters. |
| `recommendations` | `dismiss` | POST | `customers/{customersId}/recommendations:dismiss` | `operations`:array<GoogleAdsGoogleadsV26Services_DismissRecommendationRequest_DismissRecommendationOperation> `partialFailure`:boolean | --confirm | Dismisses given recommendations. |
| `recommendations` | `generate` | POST | `customers/{customersId}/recommendations:generate` | `isNewCustomer`:boolean `adGroupInfo`:array<GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_AdGroupInfo> `targetPartnerSearchNetwork`:boolean `merchantCenterAccountId`:string `campaignImageAssetCount`:integer `advertisingChannelType`:string `positiveLocationsIds`:array<string> `countryCodes`:array<string> `campaignCallAssetCount`:integer `recommendationTypes`:array<string> `negativeLocationsIds`:array<string> `biddingInfo`:GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_BiddingInfo `campaignSitelinkCount`:integer `targetContentNetwork`:boolean `conversionTrackingStatus`:string `assetGroupInfo`:array<GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_AssetGroupInfo> `languageCodes`:array<string> `budgetInfo`:GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_BudgetInfo `seedInfo`:GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_SeedInfo | --confirm | Generates Recommendations based off the requested recommendation_types. |
| `recommendationSubscriptions` | `mutateRecommendationSubscription` | POST | `customers/{customersId}/recommendationSubscriptions:mutateRecommendationSubscription` | `responseContentType`:string `partialFailure`:boolean `validateOnly`:boolean `operations`:array<RecommendationSubscriptionOperation> | --confirm / --dry-run | Mutates given subscription with corresponding apply parameters. |
| `localServices` | `appendLeadConversation` | POST | `customers/{customersId}/localServices:appendLeadConversation` | `conversations`:array<Conversation> | --confirm | RPC to append Local Services Lead Conversation resources to Local Services Lead resources. |
| `localServicesLeads` | `provideLeadFeedback` | POST | `customers/{customersId}/localServicesLeads/{localServicesLeadsId}:provideLeadFeedback` | `surveyAnswer`:string `surveyDissatisfied`:SurveyDissatisfied `surveySatisfied`:SurveySatisfied | --confirm | RPC to provide feedback on Local Services Lead resources. |
| `googleAds` | `mutate` | POST | `customers/{customersId}/googleAds:mutate` | `mutateOperations`:array<MutateOperation> `partialFailure`:boolean `responseContentType`:string `validateOnly`:boolean | --confirm / --dry-run | Executes mutate and actions operations. |
| `googleAds` | `search` | POST | `customers/{customersId}/googleAds:search` | `pageSize`:integer `query`:string `validateOnly`:boolean `pageToken`:string `searchSettings`:SearchSettings | none | Returns all rows that match the search query. |
| `googleAds` | `searchStream` | POST | `customers/{customersId}/googleAds:searchStream` | `query`:string `summaryRowSetting`:string | none | Returns all rows that match the search stream query. |
| `keywordPlanAdGroupKeywords` | `mutate` | POST | `customers/{customersId}/keywordPlanAdGroupKeywords:mutate` | `partialFailure`:boolean `validateOnly`:boolean `operations`:array<KeywordPlanAdGroupKeywordOperation> | --confirm / --dry-run | Creates, updates, or removes Keyword Plan ad group keywords. |
| `keywordPlanAdGroups` | `mutate` | POST | `customers/{customersId}/keywordPlanAdGroups:mutate` | `partialFailure`:boolean `validateOnly`:boolean `operations`:array<KeywordPlanAdGroupOperation> | --confirm / --dry-run | Creates, updates, or removes Keyword Plan ad groups. |
| `keywordPlanCampaignKeywords` | `mutate` | POST | `customers/{customersId}/keywordPlanCampaignKeywords:mutate` | `validateOnly`:boolean `operations`:array<KeywordPlanCampaignKeywordOperation> `partialFailure`:boolean | --confirm / --dry-run | Creates, updates, or removes Keyword Plan campaign keywords. |
| `keywordPlanCampaigns` | `mutate` | POST | `customers/{customersId}/keywordPlanCampaigns:mutate` | `validateOnly`:boolean `partialFailure`:boolean `operations`:array<KeywordPlanCampaignOperation> | --confirm / --dry-run | Creates, updates, or removes Keyword Plan campaigns. |
| `keywordPlans` | `mutate` | POST | `customers/{customersId}/keywordPlans:mutate` | `partialFailure`:boolean `operations`:array<KeywordPlanOperation> `validateOnly`:boolean | --confirm / --dry-run | Creates, updates, or removes keyword plans. |
| `planning` | `generateConversionRates` | POST | `generateConversionRates` | `customerReachGroup`:string `reachApplicationInfo`:AdditionalApplicationInfo `customerId`:string | none | Returns a collection of conversion rate suggestions for supported plannable products. |
| `planning` | `listBenchmarksAvailableDates` | POST | `listBenchmarksAvailableDates` | `applicationInfo`:AdditionalApplicationInfo | none | Returns a date range that supports benchmarks. |
| `planning` | `listBenchmarksLocations` | POST | `listBenchmarksLocations` | `applicationInfo`:AdditionalApplicationInfo | none | Returns the list of locations that support benchmarks (for example, countries). |
| `planning` | `listBenchmarksProducts` | POST | `listBenchmarksProducts` | `applicationInfo`:AdditionalApplicationInfo | none | Returns the list of products that supports benchmarks. |
| `planning` | `listBenchmarksSources` | POST | `listBenchmarksSources` | `benchmarksSources`:array<string> `applicationInfo`:AdditionalApplicationInfo | none | Returns the list of benchmarks sources (for example, Industry Verticals). |
| `planning` | `listPlannableLocations` | POST | `listPlannableLocations` | `reachApplicationInfo`:AdditionalApplicationInfo | none | Returns the list of plannable locations (for example, countries). |
| `planning` | `listPlannableProducts` | POST | `listPlannableProducts` | `reachApplicationInfo`:AdditionalApplicationInfo `plannableLocationId`:string | none | Returns the list of per-location plannable YouTube ad formats with allowed targeting. |
| `planning` | `listPlannableUserInterests` | POST | `listPlannableUserInterests` | `userInterestTaxonomyTypes`:array<string> `customerId`:string `pathQuery`:string `nameQuery`:string `reachApplicationInfo`:AdditionalApplicationInfo | none | Returns the list of plannable user interests. |
| `planning` | `listPlannableUserLists` | POST | `listPlannableUserLists` | `reachApplicationInfo`:AdditionalApplicationInfo `customerId`:string `customerReachGroup`:string | none | Returns the list of plannable user lists with their plannable status. |
| `audienceInsights` | `listInsightsEligibleDates` | POST | `audienceInsights:listInsightsEligibleDates` | `insightsApplicationInfo`:AdditionalApplicationInfo | none | Lists date ranges for which audience insights data can be requested. |
| `geoTargetConstants` | `suggest` | POST | `geoTargetConstants:suggest` | `locationNames`:GoogleAdsGoogleadsV26Services_SuggestGeoTargetConstantsRequest_LocationNames `countryCode`:string `locale`:string `geoTargets`:GoogleAdsGoogleadsV26Services_SuggestGeoTargetConstantsRequest_GeoTargets | none | Returns GeoTargetConstant suggestions by location name or by resource name. |
| `googleAdsFields` | `get` | GET | `googleAdsFields/{googleAdsFieldsId}` | - | none | Returns just the requested field. |
| `googleAdsFields` | `search` | POST | `googleAdsFields:search` | `pageSize`:integer `pageToken`:string `query`:string | none | Returns all fields that match the search query. |
| `keywordThemeConstants` | `suggest` | POST | `keywordThemeConstants:suggest` | `queryText`:string `languageCode`:string `countryCode`:string | none | Returns KeywordThemeConstant suggestions by keyword themes. |
| `ads` | `mutate` | POST | `customers/{customersId}/ads:mutate` | `validateOnly`:boolean `partialFailure`:boolean `responseContentType`:string `operations`:array<AdOperation> | --confirm / --dry-run | Updates ads. |
| `customizerAttributes` | `mutate` | POST | `customers/{customersId}/customizerAttributes:mutate` | `responseContentType`:string `partialFailure`:boolean `operations`:array<CustomizerAttributeOperation> `validateOnly`:boolean | --confirm / --dry-run | Creates, updates or removes customizer attributes. |
| `labels` | `mutate` | POST | `customers/{customersId}/labels:mutate` | `operations`:array<LabelOperation> `partialFailure`:boolean `validateOnly`:boolean `responseContentType`:string | --confirm / --dry-run | Creates, updates, or removes labels. |
| `reservations` | `bookCampaigns` | POST | `customers/{customersId}/reservations:bookCampaigns` | `operation`:BookCampaignsOperation | --confirm | Books the requested campaigns. |
| `reservations` | `quoteCampaigns` | POST | `customers/{customersId}/reservations:quoteCampaigns` | `operation`:QuoteCampaignsOperation | none | Proposes quotes for booking campaigns. |
| `smartCampaignSettings` | `generatePMaxDraftCampaign` | POST | `customers/{customersId}/smartCampaignSettings/{smartCampaignSettingsId}:generatePMaxDraftCampaign` | `gbpEnabled`:boolean `validateOnly`:boolean `imageEnabled`:boolean | --confirm / --dry-run | Generates a Performance Max (PMax) draft campaign from an existing Smart campaign, initialized with a status of [CampaignStatus.PAUSED] and a creation status of [CampaignCreationStatus.INCOMPLETE]. |
| `smartCampaignSettings` | `getSmartCampaignStatus` | GET | `customers/{customersId}/smartCampaignSettings/{smartCampaignSettingsId}:getSmartCampaignStatus` | - | none | Returns the status of the requested Smart campaign. |
| `smartCampaignSettings` | `mutate` | POST | `customers/{customersId}/smartCampaignSettings:mutate` | `partialFailure`:boolean `operations`:array<SmartCampaignSettingOperation> `validateOnly`:boolean `responseContentType`:string | --confirm / --dry-run | Updates Smart campaign settings for campaigns. |
| `thirdPartyAppAnalyticsLinks` | `regenerateShareableLinkId` | POST | `customers/{customersId}/thirdPartyAppAnalyticsLinks/{thirdPartyAppAnalyticsLinksId}:regenerateShareableLinkId` | - | --confirm | Regenerate ThirdPartyAppAnalyticsLink.shareable_link_id that should be provided to the third party when setting up app analytics. |
