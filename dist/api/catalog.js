/**
 * GENERATED FILE - do not edit by hand.
 *
 * Source: the Google Ads API v26 REST discovery document
 * (revision 20261216), trimmed into scripts/discovery/v26.json by
 * `npm run catalog:fetch`. Regenerate with `npm run catalog:generate`
 * (CI fails on drift via `npm run catalog:check`).
 *
 * Every REST method in the API is represented: `google-ads-axi <resource> <verb>`
 * dispatches through this table, so the generic engine covers the whole API.
 */
export const API_VERSION = "v26";
export const DISCOVERY_REVISION = "20261216";
export const CATALOG_SOURCE = "Google Ads API v26 discovery revision 20261216";
/** Groups in display order. */
export const GROUPS = [
    [
        "account",
        "Account & access"
    ],
    [
        "campaigns",
        "Campaigns, budgets & bidding"
    ],
    [
        "ad-groups",
        "Ad groups & ads"
    ],
    [
        "assets",
        "Assets & asset groups"
    ],
    [
        "audiences",
        "Audiences & user lists"
    ],
    [
        "conversions",
        "Conversions & uploads"
    ],
    [
        "automation",
        "Automation (batch jobs, operations, recommendations)"
    ],
    [
        "local-services",
        "Local Services"
    ],
    [
        "reporting",
        "Reporting (GAQL)"
    ],
    [
        "planning",
        "Planning, keyword plans & benchmarks"
    ],
    [
        "reference",
        "Reference data & metadata"
    ],
    [
        "other",
        "Other"
    ]
];
/** POST verbs that read or compute (no --confirm). Exported for docs and tests. */
export const READ_LIKE_POST_VERBS = [
    "checkLocalServicesEligibility",
    "generateAdGroupThemes",
    "generateAudienceCompositionInsights",
    "generateAudienceDefinition",
    "generateAudienceOverlapInsights",
    "generateBenchmarksMetrics",
    "generateConversionRates",
    "generateCreatorInsights",
    "generateImages",
    "generateInsightsFinderReport",
    "generateKeywordForecastMetrics",
    "generateKeywordHistoricalMetrics",
    "generateKeywordIdeas",
    "generateReachForecast",
    "generateShareablePreviews",
    "generateSuggestedTargetingInsights",
    "generateTargetingSuggestionMetrics",
    "generateText",
    "generateTrendingInsights",
    "listBenchmarksAvailableDates",
    "listBenchmarksLocations",
    "listBenchmarksProducts",
    "listBenchmarksSources",
    "listInsightsEligibleDates",
    "listPlannableLocations",
    "listPlannableProducts",
    "listPlannableUserInterests",
    "listPlannableUserLists",
    "quoteCampaigns",
    "search",
    "search",
    "searchAudienceInsightsAttributes",
    "searchStream",
    "suggest",
    "suggest",
    "suggestBrands",
    "suggestKeywordThemes",
    "suggestSmartCampaignAd",
    "suggestSmartCampaignBudgetOptions",
    "suggestTravelAssets",
    "wait"
];
export const RESOURCES = [
    {
        "r": "accountBudgetProposals",
        "path": "customers.accountBudgetProposals",
        "label": "Account Budget Proposals",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.accountBudgetProposals.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes account budget proposals.",
                "h": "POST",
                "p": "customers/{customersId}/accountBudgetProposals:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAccountBudgetProposalRequest",
                "res": "MutateAccountBudgetProposalResponse",
                "f": [
                    {
                        "n": "operation",
                        "t": "AccountBudgetProposalOperation",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "accountLinks",
        "path": "customers.accountLinks",
        "label": "Account Links",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.accountLinks.create",
                "m": "create",
                "d": "Creates an account link.",
                "h": "POST",
                "p": "customers/{customersId}/accountLinks:create",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "CreateAccountLinkRequest",
                "res": "CreateAccountLinkResponse",
                "f": [
                    {
                        "n": "accountLink",
                        "t": "AccountLink",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.accountLinks.mutate",
                "m": "mutate",
                "d": "Creates or removes an account link.",
                "h": "POST",
                "p": "customers/{customersId}/accountLinks:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAccountLinkRequest",
                "res": "MutateAccountLinkResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operation",
                        "t": "AccountLinkOperation",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "billingSetups",
        "path": "customers.billingSetups",
        "label": "Billing Setups",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.billingSetups.mutate",
                "m": "mutate",
                "d": "Creates a billing setup, or cancels an existing billing setup.",
                "h": "POST",
                "p": "customers/{customersId}/billingSetups:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateBillingSetupRequest",
                "res": "MutateBillingSetupResponse",
                "f": [
                    {
                        "n": "operation",
                        "t": "BillingSetupOperation",
                        "d": "Required."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "CampaignGoalConfigs",
        "path": "customers.CampaignGoalConfigs",
        "label": "Campaign Goal Configs",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.CampaignGoalConfigs.mutate",
                "m": "mutate",
                "d": "Create or update campaign goal configs.",
                "h": "POST",
                "p": "customers/{customersId}/CampaignGoalConfigs:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignGoalConfigsRequest",
                "res": "MutateCampaignGoalConfigsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<CampaignGoalConfigOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "Optional."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "Optional."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "conversionGoalCampaignConfigs",
        "path": "customers.conversionGoalCampaignConfigs",
        "label": "Conversion Goal Campaign Configs",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.conversionGoalCampaignConfigs.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes conversion goal campaign config.",
                "h": "POST",
                "p": "customers/{customersId}/conversionGoalCampaignConfigs:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateConversionGoalCampaignConfigsRequest",
                "res": "MutateConversionGoalCampaignConfigsResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<ConversionGoalCampaignConfigOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customConversionGoals",
        "path": "customers.customConversionGoals",
        "label": "Custom Conversion Goals",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customConversionGoals.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes custom conversion goals.",
                "h": "POST",
                "p": "customers/{customersId}/customConversionGoals:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomConversionGoalsRequest",
                "res": "MutateCustomConversionGoalsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<CustomConversionGoalOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customerAssets",
        "path": "customers.customerAssets",
        "label": "Customer Assets",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerAssets.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes customer assets.",
                "h": "POST",
                "p": "customers/{customersId}/customerAssets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerAssetsRequest",
                "res": "MutateCustomerAssetsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<CustomerAssetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customerAssetSets",
        "path": "customers.customerAssetSets",
        "label": "Customer Asset Sets",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerAssetSets.mutate",
                "m": "mutate",
                "d": "Creates, or removes customer asset sets.",
                "h": "POST",
                "p": "customers/{customersId}/customerAssetSets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerAssetSetsRequest",
                "res": "MutateCustomerAssetSetsResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<CustomerAssetSetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customerBudgetNetworkSettings",
        "path": "customers.customerBudgetNetworkSettings",
        "label": "Customer Budget Network Settings",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerBudgetNetworkSettings.mutate",
                "m": "mutate",
                "d": "Creates or updates the customer budget network setting.",
                "h": "POST",
                "p": "customers/{customersId}/customerBudgetNetworkSettings:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerBudgetNetworkSettingRequest",
                "res": "MutateCustomerBudgetNetworkSettingResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operation",
                        "t": "CustomerBudgetNetworkSettingOperation",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customerClientLinks",
        "path": "customers.customerClientLinks",
        "label": "Customer Client Links",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerClientLinks.mutate",
                "m": "mutate",
                "d": "Creates or updates a customer client link.",
                "h": "POST",
                "p": "customers/{customersId}/customerClientLinks:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerClientLinkRequest",
                "res": "MutateCustomerClientLinkResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operation",
                        "t": "CustomerClientLinkOperation",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customerConversionGoals",
        "path": "customers.customerConversionGoals",
        "label": "Customer Conversion Goals",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerConversionGoals.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes customer conversion goals.",
                "h": "POST",
                "p": "customers/{customersId}/customerConversionGoals:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerConversionGoalsRequest",
                "res": "MutateCustomerConversionGoalsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<CustomerConversionGoalOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "CustomerCustomizers",
        "path": "customers.CustomerCustomizers",
        "label": "Customer Customizers",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.CustomerCustomizers.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes customer customizers.",
                "h": "POST",
                "p": "customers/{customersId}/CustomerCustomizers:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerCustomizersRequest",
                "res": "MutateCustomerCustomizersResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<CustomerCustomizerOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customerLabels",
        "path": "customers.customerLabels",
        "label": "Customer Labels",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerLabels.mutate",
                "m": "mutate",
                "d": "Creates and removes customer-label relationships.",
                "h": "POST",
                "p": "customers/{customersId}/customerLabels:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerLabelsRequest",
                "res": "MutateCustomerLabelsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<CustomerLabelOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customerManagerLinks",
        "path": "customers.customerManagerLinks",
        "label": "Customer Manager Links",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerManagerLinks.moveManagerLink",
                "m": "moveManagerLink",
                "d": "Moves a client customer to a new manager customer.",
                "h": "POST",
                "p": "customers/{customersId}/customerManagerLinks:moveManagerLink",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MoveManagerLinkRequest",
                "res": "MoveManagerLinkResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "previousCustomerManagerLink",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "newManager",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.customerManagerLinks.mutate",
                "m": "mutate",
                "d": "Updates customer manager links.",
                "h": "POST",
                "p": "customers/{customersId}/customerManagerLinks:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerManagerLinkRequest",
                "res": "MutateCustomerManagerLinkResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<CustomerManagerLinkOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customerNegativeCriteria",
        "path": "customers.customerNegativeCriteria",
        "label": "Customer Negative Criteria",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerNegativeCriteria.mutate",
                "m": "mutate",
                "d": "Creates or removes criteria.",
                "h": "POST",
                "p": "customers/{customersId}/customerNegativeCriteria:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerNegativeCriteriaRequest",
                "res": "MutateCustomerNegativeCriteriaResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<CustomerNegativeCriterionOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customers",
        "path": "customers",
        "label": "Customers",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.checkLocalServicesEligibility",
                "m": "checkLocalServicesEligibility",
                "d": "Returns the Local Services eligibility status and valid categories for a given Customer and GBP Listing ID.",
                "h": "POST",
                "p": "customers/{customersId}:checkLocalServicesEligibility",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "CheckLocalServicesEligibilityRequest",
                "res": "CheckLocalServicesEligibilityResponse",
                "f": [
                    {
                        "n": "listingId",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.createCustomerClient",
                "m": "createCustomerClient",
                "d": "Creates a new client under manager.",
                "h": "POST",
                "p": "customers/{customersId}:createCustomerClient",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "CreateCustomerClientRequest",
                "res": "CreateCustomerClientResponse",
                "f": [
                    {
                        "n": "accessRole",
                        "t": "string",
                        "d": "The proposed role of user on the created client customer.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "ADMIN",
                            "STANDARD",
                            "READ_ONLY",
                            "EMAIL_ONLY"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "customerClient",
                        "t": "Customer",
                        "d": "Required."
                    },
                    {
                        "n": "emailAddress",
                        "t": "string",
                        "d": "Email address of the user who should be invited on the created client customer."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.generateAdGroupThemes",
                "m": "generateAdGroupThemes",
                "d": "Returns a list of suggested AdGroups and suggested modifications (text, match type) for the given keywords.",
                "h": "POST",
                "p": "customers/{customersId}:generateAdGroupThemes",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateAdGroupThemesRequest",
                "res": "GenerateAdGroupThemesResponse",
                "f": [
                    {
                        "n": "adGroups",
                        "t": "array<string>",
                        "d": "Required."
                    },
                    {
                        "n": "keywords",
                        "t": "array<string>",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateAudienceCompositionInsights",
                "m": "generateAudienceCompositionInsights",
                "d": "Returns a collection of attributes that are represented in an audience of interest, with metrics that compare each attribute's share of the audience with its share of a baseline audience.",
                "h": "POST",
                "p": "customers/{customersId}:generateAudienceCompositionInsights",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateAudienceCompositionInsightsRequest",
                "res": "GenerateAudienceCompositionInsightsResponse",
                "f": [
                    {
                        "n": "audience",
                        "t": "InsightsAudience",
                        "d": "Required."
                    },
                    {
                        "n": "dataMonth",
                        "t": "string",
                        "d": "The one-month range of historical data to use for insights, in the format \"yyyy-mm\"."
                    },
                    {
                        "n": "baselineAudience",
                        "t": "InsightsAudience",
                        "d": "The baseline audience to which the audience of interest is being compared."
                    },
                    {
                        "n": "customerInsightsGroup",
                        "t": "string",
                        "d": "The name of the customer being planned for."
                    },
                    {
                        "n": "dimensions",
                        "t": "array<string>",
                        "d": "Required."
                    },
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateAudienceDefinition",
                "m": "generateAudienceDefinition",
                "d": "Returns a collection of audience attributes using generative AI based on the provided audience description.",
                "h": "POST",
                "p": "customers/{customersId}:generateAudienceDefinition",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateAudienceDefinitionRequest",
                "res": "GenerateAudienceDefinitionResponse",
                "f": [
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "audienceDescription",
                        "t": "InsightsAudienceDescription",
                        "d": "Required."
                    },
                    {
                        "n": "customerInsightsGroup",
                        "t": "string",
                        "d": "Optional."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateAudienceOverlapInsights",
                "m": "generateAudienceOverlapInsights",
                "d": "Returns a collection of audience attributes along with estimates of the overlap between their potential YouTube reach and that of a given input attribute.",
                "h": "POST",
                "p": "customers/{customersId}:generateAudienceOverlapInsights",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateAudienceOverlapInsightsRequest",
                "res": "GenerateAudienceOverlapInsightsResponse",
                "f": [
                    {
                        "n": "customerInsightsGroup",
                        "t": "string",
                        "d": "The name of the customer being planned for."
                    },
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "primaryAttribute",
                        "t": "AudienceInsightsAttribute",
                        "d": "Required."
                    },
                    {
                        "n": "countryLocation",
                        "t": "LocationInfo",
                        "d": "Required."
                    },
                    {
                        "n": "dimensions",
                        "t": "array<string>",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateBenchmarksMetrics",
                "m": "generateBenchmarksMetrics",
                "d": "Returns YouTube advertisement metrics for the given client against industry benchmarks.",
                "h": "POST",
                "p": "customers/{customersId}:generateBenchmarksMetrics",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateBenchmarksMetricsRequest",
                "res": "GenerateBenchmarksMetricsResponse",
                "f": [
                    {
                        "n": "location",
                        "t": "LocationInfo",
                        "d": "Required."
                    },
                    {
                        "n": "benchmarksSource",
                        "t": "BenchmarksSource",
                        "d": "Required."
                    },
                    {
                        "n": "categoryFilter",
                        "t": "CategoryFilter",
                        "d": "A list of Product & Service Categories for scoping a YouTube benchmarks analysis."
                    },
                    {
                        "n": "breakdownDefinition",
                        "t": "BreakdownDefinition",
                        "d": "Optional."
                    },
                    {
                        "n": "supplementalData",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "dateRange",
                        "t": "DateRange",
                        "d": "The date range to aggregate metrics over."
                    },
                    {
                        "n": "productFilter",
                        "t": "ProductFilter",
                        "d": "Required."
                    },
                    {
                        "n": "applicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Additional information on the application issuing the request."
                    },
                    {
                        "n": "customerBenchmarksGroup",
                        "t": "string",
                        "d": "The name of the customer being planned for."
                    },
                    {
                        "n": "currencyCode",
                        "t": "string",
                        "d": "Optional."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateCreatorInsights",
                "m": "generateCreatorInsights",
                "d": "Returns insights for a collection of YouTube Creators and Channels.",
                "h": "POST",
                "p": "customers/{customersId}:generateCreatorInsights",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateCreatorInsightsRequest",
                "res": "GenerateCreatorInsightsResponse",
                "f": [
                    {
                        "n": "countryLocations",
                        "t": "array<LocationInfo>",
                        "d": "Required."
                    },
                    {
                        "n": "subCountryLocations",
                        "t": "array<LocationInfo>",
                        "d": "The sub-country geographic locations to search that apply to the criteria."
                    },
                    {
                        "n": "searchTopics",
                        "t": "SearchTopics",
                        "d": "Search for relevant creators who make content about the specified topics."
                    },
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "searchChannels",
                        "t": "GoogleAdsGoogleadsV26Services_GenerateCreatorInsightsRequest_YouTubeChannels",
                        "d": "YouTube Channel IDs and YouTube Channel handles for Creator Insights."
                    },
                    {
                        "n": "supplementalData",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "customerInsightsGroup",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "searchAttributes",
                        "t": "GoogleAdsGoogleadsV26Services_GenerateCreatorInsightsRequest_SearchAttributes",
                        "d": "The attributes used to identify top creators."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateInsightsFinderReport",
                "m": "generateInsightsFinderReport",
                "d": "Creates a saved report that can be viewed in the Insights Finder tool.",
                "h": "POST",
                "p": "customers/{customersId}:generateInsightsFinderReport",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateInsightsFinderReportRequest",
                "res": "GenerateInsightsFinderReportResponse",
                "f": [
                    {
                        "n": "customerInsightsGroup",
                        "t": "string",
                        "d": "The name of the customer being planned for."
                    },
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "baselineAudience",
                        "t": "InsightsAudience",
                        "d": "Required."
                    },
                    {
                        "n": "specificAudience",
                        "t": "InsightsAudience",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateKeywordForecastMetrics",
                "m": "generateKeywordForecastMetrics",
                "d": "Returns metrics (such as impressions, clicks, total cost) of a keyword forecast for the given campaign.",
                "h": "POST",
                "p": "customers/{customersId}:generateKeywordForecastMetrics",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateKeywordForecastMetricsRequest",
                "res": "GenerateKeywordForecastMetricsResponse",
                "f": [
                    {
                        "n": "forecastPeriod",
                        "t": "DateRange",
                        "d": "The date range for the forecast."
                    },
                    {
                        "n": "currencyCode",
                        "t": "string",
                        "d": "The currency used for exchange rate conversion."
                    },
                    {
                        "n": "campaign",
                        "t": "CampaignToForecast",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateKeywordHistoricalMetrics",
                "m": "generateKeywordHistoricalMetrics",
                "d": "Returns a list of keyword historical metrics.",
                "h": "POST",
                "p": "customers/{customersId}:generateKeywordHistoricalMetrics",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateKeywordHistoricalMetricsRequest",
                "res": "GenerateKeywordHistoricalMetricsResponse",
                "f": [
                    {
                        "n": "historicalMetricsOptions",
                        "t": "HistoricalMetricsOptions",
                        "d": "The options for historical metrics data."
                    },
                    {
                        "n": "keywords",
                        "t": "array<string>",
                        "d": "A list of keywords to get historical metrics."
                    },
                    {
                        "n": "includeAdultKeywords",
                        "t": "boolean",
                        "d": "If true, adult keywords will be included in response."
                    },
                    {
                        "n": "geoTargetConstants",
                        "t": "array<string>",
                        "d": "The resource names of the location to target."
                    },
                    {
                        "n": "keywordPlanNetwork",
                        "t": "string",
                        "d": "Targeting network.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "GOOGLE_SEARCH",
                            "GOOGLE_SEARCH_AND_PARTNERS"
                        ]
                    },
                    {
                        "n": "language",
                        "t": "string",
                        "d": "The resource name of the language to target."
                    },
                    {
                        "n": "aggregateMetrics",
                        "t": "KeywordPlanAggregateMetrics",
                        "d": "The aggregate fields to include in response."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateKeywordIdeas",
                "m": "generateKeywordIdeas",
                "d": "Returns a list of keyword ideas.",
                "h": "POST",
                "p": "customers/{customersId}:generateKeywordIdeas",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateKeywordIdeasRequest",
                "res": "GenerateKeywordIdeaResponse",
                "f": [
                    {
                        "n": "language",
                        "t": "string",
                        "d": "The resource name of the language to target."
                    },
                    {
                        "n": "pageToken",
                        "t": "string",
                        "d": "Token of the page to retrieve."
                    },
                    {
                        "n": "keywordAndUrlSeed",
                        "t": "KeywordAndUrlSeed",
                        "d": "A Keyword and a specific Url to generate ideas from for example, cars, www.example.com/cars."
                    },
                    {
                        "n": "pageSize",
                        "t": "integer",
                        "d": "Number of results to retrieve in a single page."
                    },
                    {
                        "n": "aggregateMetrics",
                        "t": "KeywordPlanAggregateMetrics",
                        "d": "The aggregate fields to include in response."
                    },
                    {
                        "n": "geoTargetConstants",
                        "t": "array<string>",
                        "d": "The resource names of the location to target."
                    },
                    {
                        "n": "siteSeed",
                        "t": "SiteSeed",
                        "d": "The site to generate ideas from, for example, www.example.com."
                    },
                    {
                        "n": "urlSeed",
                        "t": "UrlSeed",
                        "d": "A specific url to generate ideas from, for example, www.example.com/cars."
                    },
                    {
                        "n": "keywordPlanNetwork",
                        "t": "string",
                        "d": "Targeting network.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "GOOGLE_SEARCH",
                            "GOOGLE_SEARCH_AND_PARTNERS"
                        ]
                    },
                    {
                        "n": "keywordAnnotation",
                        "t": "array<string>",
                        "d": "The keyword annotations to include in response."
                    },
                    {
                        "n": "historicalMetricsOptions",
                        "t": "HistoricalMetricsOptions",
                        "d": "The options for historical metrics data."
                    },
                    {
                        "n": "keywordSeed",
                        "t": "KeywordSeed",
                        "d": "A Keyword or phrase to generate ideas from, for example, cars."
                    },
                    {
                        "n": "includeAdultKeywords",
                        "t": "boolean",
                        "d": "If true, adult keywords will be included in response."
                    }
                ],
                "paged": true,
                "write": false
            },
            {
                "id": "googleads.customers.generateReachForecast",
                "m": "generateReachForecast",
                "d": "Generates a reach forecast for a given targeting / product mix.",
                "h": "POST",
                "p": "customers/{customersId}:generateReachForecast",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateReachForecastRequest",
                "res": "GenerateReachForecastResponse",
                "f": [
                    {
                        "n": "cookieFrequencyCapSetting",
                        "t": "FrequencyCap",
                        "d": "Chosen cookie frequency cap to be applied to each planned product."
                    },
                    {
                        "n": "targeting",
                        "t": "Targeting",
                        "d": "The targeting to be applied to all products selected in the product mix."
                    },
                    {
                        "n": "minEffectiveFrequency",
                        "t": "integer",
                        "d": "Chosen minimum effective frequency (the number of times a person was exposed to the ad) for the reported reach metrics [1-10]."
                    },
                    {
                        "n": "reachApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "campaignDuration",
                        "t": "CampaignDuration",
                        "d": "Required."
                    },
                    {
                        "n": "currencyCode",
                        "t": "string",
                        "d": "The currency code."
                    },
                    {
                        "n": "customerReachGroup",
                        "t": "string",
                        "d": "The name of the customer being planned for."
                    },
                    {
                        "n": "plannedProducts",
                        "t": "array<PlannedProduct>",
                        "d": "Required."
                    },
                    {
                        "n": "effectiveFrequencyLimit",
                        "t": "EffectiveFrequencyLimit",
                        "d": "The highest minimum effective frequency (the number of times a person was exposed to the ad) value [1-10] to include in Forecast.effective_frequency_breakdowns."
                    },
                    {
                        "n": "forecastMetricOptions",
                        "t": "ForecastMetricOptions",
                        "d": "Controls the forecast metrics returned in the response."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateShareablePreviews",
                "m": "generateShareablePreviews",
                "d": "Returns the requested Shareable Preview.",
                "h": "POST",
                "p": "customers/{customersId}:generateShareablePreviews",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateShareablePreviewsRequest",
                "res": "GenerateShareablePreviewsResponse",
                "f": [
                    {
                        "n": "operation",
                        "t": "GenerateShareablePreviewsOperation",
                        "d": "The operation to generate shareable previews."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateSuggestedTargetingInsights",
                "m": "generateSuggestedTargetingInsights",
                "d": "Returns a collection of targeting insights (e.g.",
                "h": "POST",
                "p": "customers/{customersId}:generateSuggestedTargetingInsights",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateSuggestedTargetingInsightsRequest",
                "res": "GenerateSuggestedTargetingInsightsResponse",
                "f": [
                    {
                        "n": "audienceDefinition",
                        "t": "InsightsAudienceDefinition",
                        "d": "Provide a seed audience to get suggestions for."
                    },
                    {
                        "n": "audienceDescription",
                        "t": "InsightsAudienceDescription",
                        "d": "Provide a text description of an audience to get AI-generated targeting suggestions."
                    },
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "customerInsightsGroup",
                        "t": "string",
                        "d": "Optional."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateTargetingSuggestionMetrics",
                "m": "generateTargetingSuggestionMetrics",
                "d": "Returns potential reach metrics for targetable audiences.",
                "h": "POST",
                "p": "customers/{customersId}:generateTargetingSuggestionMetrics",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateTargetingSuggestionMetricsRequest",
                "res": "GenerateTargetingSuggestionMetricsResponse",
                "f": [
                    {
                        "n": "customerInsightsGroup",
                        "t": "string",
                        "d": "Optional."
                    },
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "audiences",
                        "t": "array<InsightsAudience>",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.generateTrendingInsights",
                "m": "generateTrendingInsights",
                "d": "Returns insights for trending content on YouTube.",
                "h": "POST",
                "p": "customers/{customersId}:generateTrendingInsights",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateTrendingInsightsRequest",
                "res": "GenerateTrendingInsightsResponse",
                "f": [
                    {
                        "n": "subCountryLocations",
                        "t": "array<LocationInfo>",
                        "d": "Optional."
                    },
                    {
                        "n": "supplementalData",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "searchAudience",
                        "t": "SearchAudience",
                        "d": "An audience to search for trending content in."
                    },
                    {
                        "n": "countryLocation",
                        "t": "LocationInfo",
                        "d": "Required."
                    },
                    {
                        "n": "searchTopics",
                        "t": "SearchTopics",
                        "d": "Content topics to return trend information for."
                    },
                    {
                        "n": "customerInsightsGroup",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.getIdentityVerification",
                "m": "getIdentityVerification",
                "d": "Returns Identity Verification information.",
                "h": "GET",
                "p": "customers/{customersId}/getIdentityVerification",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "res": "GetIdentityVerificationResponse",
                "f": [],
                "write": false
            },
            {
                "id": "googleads.customers.listAccessibleCustomers",
                "m": "listAccessibleCustomers",
                "d": "Returns resource names of customers directly accessible by the user authenticating the call.",
                "h": "GET",
                "p": "customers:listAccessibleCustomers",
                "params": [],
                "res": "ListAccessibleCustomersResponse",
                "f": [],
                "write": false
            },
            {
                "id": "googleads.customers.mutate",
                "m": "mutate",
                "d": "Updates a customer.",
                "h": "POST",
                "p": "customers/{customersId}:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerRequest",
                "res": "MutateCustomerResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operation",
                        "t": "CustomerOperation",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.removeCampaignAutomaticallyCreatedAsset",
                "m": "removeCampaignAutomaticallyCreatedAsset",
                "d": "Removes text customization (formerly automatically created assets) from a campaign.",
                "h": "POST",
                "p": "customers/{customersId}:removeCampaignAutomaticallyCreatedAsset",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "RemoveCampaignAutomaticallyCreatedAssetRequest",
                "res": "RemoveCampaignAutomaticallyCreatedAssetResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<RemoveCampaignAutomaticallyCreatedAssetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.searchAudienceInsightsAttributes",
                "m": "searchAudienceInsightsAttributes",
                "d": "Searches for audience attributes that can be used to generate insights.",
                "h": "POST",
                "p": "customers/{customersId}:searchAudienceInsightsAttributes",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "ListAudienceInsightsAttributesRequest",
                "res": "ListAudienceInsightsAttributesResponse",
                "f": [
                    {
                        "n": "knowledgeGraphEntitySearchOptions",
                        "t": "KnowledgeGraphEntitySearchOptions",
                        "d": "Optional."
                    },
                    {
                        "n": "youtubeReachLocation",
                        "t": "LocationInfo",
                        "d": "If present, potential YouTube reach estimates within the specified market will be returned for attributes for which they are available."
                    },
                    {
                        "n": "dimensions",
                        "t": "array<string>",
                        "d": "Required."
                    },
                    {
                        "n": "queryText",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "locationCountryFilters",
                        "t": "array<LocationInfo>",
                        "d": "If SUB_COUNTRY_LOCATION attributes are one of the requested dimensions and this field is present, then the SUB_COUNTRY_LOCATION attributes returned will be located in these countries."
                    },
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "customerInsightsGroup",
                        "t": "string",
                        "d": "The name of the customer being planned for."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.startIdentityVerification",
                "m": "startIdentityVerification",
                "d": "Starts Identity Verification for a given verification program type.",
                "h": "POST",
                "p": "customers/{customersId}:startIdentityVerification",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "StartIdentityVerificationRequest",
                "res": "Empty",
                "f": [
                    {
                        "n": "verificationProgram",
                        "t": "string",
                        "d": "Required.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "ADVERTISER_IDENTITY_VERIFICATION"
                        ]
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.suggestBrands",
                "m": "suggestBrands",
                "d": "Rpc to return a list of matching brands based on a prefix for this customer.",
                "h": "POST",
                "p": "customers/{customersId}:suggestBrands",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "SuggestBrandsRequest",
                "res": "SuggestBrandsResponse",
                "f": [
                    {
                        "n": "brandPrefix",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "selectedBrands",
                        "t": "array<string>",
                        "d": "Optional."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.suggestKeywordThemes",
                "m": "suggestKeywordThemes",
                "d": "Suggests keyword themes to advertise on.",
                "h": "POST",
                "p": "customers/{customersId}:suggestKeywordThemes",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "SuggestKeywordThemesRequest",
                "res": "SuggestKeywordThemesResponse",
                "f": [
                    {
                        "n": "suggestionInfo",
                        "t": "SmartCampaignSuggestionInfo",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.suggestSmartCampaignAd",
                "m": "suggestSmartCampaignAd",
                "d": "Suggests a Smart campaign ad compatible with the Ad family of resources, based on data points such as targeting and the business to advertise.",
                "h": "POST",
                "p": "customers/{customersId}:suggestSmartCampaignAd",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "SuggestSmartCampaignAdRequest",
                "res": "SuggestSmartCampaignAdResponse",
                "f": [
                    {
                        "n": "suggestionInfo",
                        "t": "SmartCampaignSuggestionInfo",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.suggestSmartCampaignBudgetOptions",
                "m": "suggestSmartCampaignBudgetOptions",
                "d": "Returns BudgetOption suggestions.",
                "h": "POST",
                "p": "customers/{customersId}:suggestSmartCampaignBudgetOptions",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "SuggestSmartCampaignBudgetOptionsRequest",
                "res": "SuggestSmartCampaignBudgetOptionsResponse",
                "f": [
                    {
                        "n": "campaign",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "suggestionInfo",
                        "t": "SmartCampaignSuggestionInfo",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.suggestTravelAssets",
                "m": "suggestTravelAssets",
                "d": "Returns Travel Asset suggestions.",
                "h": "POST",
                "p": "customers/{customersId}:suggestTravelAssets",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "SuggestTravelAssetsRequest",
                "res": "SuggestTravelAssetsResponse",
                "f": [
                    {
                        "n": "placeIds",
                        "t": "array<string>",
                        "d": "The Google Maps Place IDs of hotels for which assets are requested."
                    },
                    {
                        "n": "languageOption",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.uploadCallConversions",
                "m": "uploadCallConversions",
                "d": "Processes the given call conversions.",
                "h": "POST",
                "p": "customers/{customersId}:uploadCallConversions",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "UploadCallConversionsRequest",
                "res": "UploadCallConversionsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "conversions",
                        "t": "array<CallConversion>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.uploadClickConversions",
                "m": "uploadClickConversions",
                "d": "Processes the given click conversions.",
                "h": "POST",
                "p": "customers/{customersId}:uploadClickConversions",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "UploadClickConversionsRequest",
                "res": "UploadClickConversionsResponse",
                "f": [
                    {
                        "n": "conversions",
                        "t": "array<ClickConversion>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If `true`, the request is validated but not executed."
                    },
                    {
                        "n": "jobId",
                        "t": "integer",
                        "d": "Optional."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.uploadConversionAdjustments",
                "m": "uploadConversionAdjustments",
                "d": "Processes the given conversion adjustments.",
                "h": "POST",
                "p": "customers/{customersId}:uploadConversionAdjustments",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "UploadConversionAdjustmentsRequest",
                "res": "UploadConversionAdjustmentsResponse",
                "f": [
                    {
                        "n": "conversionAdjustments",
                        "t": "array<ConversionAdjustment>",
                        "d": "Required."
                    },
                    {
                        "n": "jobId",
                        "t": "integer",
                        "d": "Optional."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.uploadUserData",
                "m": "uploadUserData",
                "d": "Uploads the given user data.",
                "h": "POST",
                "p": "customers/{customersId}:uploadUserData",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "UploadUserDataRequest",
                "res": "UploadUserDataResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<UserDataOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "customerMatchUserListMetadata",
                        "t": "CustomerMatchUserListMetadata",
                        "d": "Metadata for data updates to a Customer Match user list."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "customerSkAdNetworkConversionValueSchemas",
        "path": "customers.customerSkAdNetworkConversionValueSchemas",
        "label": "Customer SKAdNetwork Conversion Value Schemas",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerSkAdNetworkConversionValueSchemas.mutate",
                "m": "mutate",
                "d": "Creates or updates the CustomerSkAdNetworkConversionValueSchema.",
                "h": "POST",
                "p": "customers/{customersId}/customerSkAdNetworkConversionValueSchemas:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerSkAdNetworkConversionValueSchemaRequest",
                "res": "MutateCustomerSkAdNetworkConversionValueSchemaResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operation",
                        "t": "CustomerSkAdNetworkConversionValueSchemaOperation",
                        "d": "The operation to perform."
                    },
                    {
                        "n": "enableWarnings",
                        "t": "boolean",
                        "d": "Optional."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customerUserAccesses",
        "path": "customers.customerUserAccesses",
        "label": "Customer User Accesses",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerUserAccesses.mutate",
                "m": "mutate",
                "d": "Updates, removes permission of a user on a given customer.",
                "h": "POST",
                "p": "customers/{customersId}/customerUserAccesses:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerUserAccessRequest",
                "res": "MutateCustomerUserAccessResponse",
                "f": [
                    {
                        "n": "operation",
                        "t": "CustomerUserAccessOperation",
                        "d": "Required."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "customerUserAccessInvitations",
        "path": "customers.customerUserAccessInvitations",
        "label": "Customer User Access Invitations",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.customerUserAccessInvitations.mutate",
                "m": "mutate",
                "d": "Creates or removes an access invitation.",
                "h": "POST",
                "p": "customers/{customersId}/customerUserAccessInvitations:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomerUserAccessInvitationRequest",
                "res": "MutateCustomerUserAccessInvitationResponse",
                "f": [
                    {
                        "n": "operation",
                        "t": "CustomerUserAccessInvitationOperation",
                        "d": "Required."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "dataLinks",
        "path": "customers.dataLinks",
        "label": "Data Links",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.dataLinks.create",
                "m": "create",
                "d": "Creates a data link.",
                "h": "POST",
                "p": "customers/{customersId}/dataLinks:create",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "CreateDataLinkRequest",
                "res": "CreateDataLinkResponse",
                "f": [
                    {
                        "n": "dataLink",
                        "t": "DataLink",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.dataLinks.remove",
                "m": "remove",
                "d": "Remove a data link.",
                "h": "POST",
                "p": "customers/{customersId}/dataLinks:remove",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "RemoveDataLinkRequest",
                "res": "RemoveDataLinkResponse",
                "f": [
                    {
                        "n": "resourceName",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.dataLinks.update",
                "m": "update",
                "d": "Update a data link.",
                "h": "POST",
                "p": "customers/{customersId}/dataLinks:update",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "UpdateDataLinkRequest",
                "res": "UpdateDataLinkResponse",
                "f": [
                    {
                        "n": "resourceName",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "dataLinkStatus",
                        "t": "string",
                        "d": "Required.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "REQUESTED",
                            "PENDING_APPROVAL",
                            "ENABLED",
                            "DISABLED",
                            "REVOKED",
                            "REJECTED"
                        ]
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "incentives",
        "path": "customers.incentives",
        "label": "Incentives",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.incentives.applyIncentive",
                "m": "applyIncentive",
                "d": "Applies the incentive for the ads customer.",
                "h": "POST",
                "p": "customers/{customersId}/incentives/{incentivesId}:applyIncentive",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "selectedIncentiveId",
                        "full": false
                    }
                ],
                "req": "ApplyIncentiveRequest",
                "res": "ApplyIncentiveResponse",
                "f": [
                    {
                        "n": "countryCode",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.incentives.fetchIncentive",
                "m": "fetchIncentive",
                "d": "Returns incentives for a given user.",
                "h": "GET",
                "p": "incentives:fetchIncentive",
                "params": [],
                "q": [
                    "countryCode",
                    "email",
                    "languageCode",
                    "incentiveType"
                ],
                "res": "FetchIncentiveResponse",
                "f": [],
                "write": false
            }
        ]
    },
    {
        "r": "invoices",
        "path": "customers.invoices",
        "label": "Invoices",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.invoices.list",
                "m": "list",
                "d": "Returns all invoices associated with a billing setup, for a given month.",
                "h": "GET",
                "p": "customers/{customersId}/invoices",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "q": [
                    "includeGranularLevelInvoiceDetails",
                    "issueMonth",
                    "issueYear",
                    "billingSetup"
                ],
                "res": "ListInvoicesResponse",
                "f": [],
                "write": false
            }
        ]
    },
    {
        "r": "multiPartyAuthReview",
        "path": "customers.multiPartyAuthReview",
        "label": "Multi-party Auth Review",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.multiPartyAuthReview.resolve",
                "m": "resolve",
                "d": "Resolves the status of a Multi-Party Authorization review.",
                "h": "POST",
                "p": "customers/{customersId}/multiPartyAuthReview:resolve",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "ResolveMultiPartyAuthReviewRequest",
                "res": "ResolveMultiPartyAuthReviewResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<ResolveMultiPartyAuthReviewOperation>",
                        "d": "Required."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "paymentsAccounts",
        "path": "customers.paymentsAccounts",
        "label": "Payments Accounts",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.paymentsAccounts.list",
                "m": "list",
                "d": "Returns all payments accounts associated with all managers between the login customer ID and specified serving customer in the hierarchy, inclusive.",
                "h": "GET",
                "p": "customers/{customersId}/paymentsAccounts",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "res": "ListPaymentsAccountsResponse",
                "f": [],
                "write": false
            }
        ]
    },
    {
        "r": "productLinkInvitations",
        "path": "customers.productLinkInvitations",
        "label": "Product Link Invitations",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.productLinkInvitations.create",
                "m": "create",
                "d": "Creates a product link invitation.",
                "h": "POST",
                "p": "customers/{customersId}/productLinkInvitations:create",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "CreateProductLinkInvitationRequest",
                "res": "CreateProductLinkInvitationResponse",
                "f": [
                    {
                        "n": "productLinkInvitation",
                        "t": "ProductLinkInvitation",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.productLinkInvitations.remove",
                "m": "remove",
                "d": "Remove a product link invitation.",
                "h": "POST",
                "p": "customers/{customersId}/productLinkInvitations:remove",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "RemoveProductLinkInvitationRequest",
                "res": "RemoveProductLinkInvitationResponse",
                "f": [
                    {
                        "n": "resourceName",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.productLinkInvitations.update",
                "m": "update",
                "d": "Update a product link invitation.",
                "h": "POST",
                "p": "customers/{customersId}/productLinkInvitations:update",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "UpdateProductLinkInvitationRequest",
                "res": "UpdateProductLinkInvitationResponse",
                "f": [
                    {
                        "n": "productLinkInvitationStatus",
                        "t": "string",
                        "d": "Required.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "ACCEPTED",
                            "REQUESTED",
                            "PENDING_APPROVAL",
                            "REVOKED",
                            "REJECTED",
                            "EXPIRED"
                        ]
                    },
                    {
                        "n": "resourceName",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "productLinks",
        "path": "customers.productLinks",
        "label": "Product Links",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.productLinks.create",
                "m": "create",
                "d": "Creates a product link.",
                "h": "POST",
                "p": "customers/{customersId}/productLinks:create",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "CreateProductLinkRequest",
                "res": "CreateProductLinkResponse",
                "f": [
                    {
                        "n": "productLink",
                        "t": "ProductLink",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.productLinks.remove",
                "m": "remove",
                "d": "Removes a product link.",
                "h": "POST",
                "p": "customers/{customersId}/productLinks:remove",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "RemoveProductLinkRequest",
                "res": "RemoveProductLinkResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "resourceName",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "userListCustomerTypes",
        "path": "customers.userListCustomerTypes",
        "label": "User List Customer Types",
        "group": "account",
        "methods": [
            {
                "id": "googleads.customers.userListCustomerTypes.mutate",
                "m": "mutate",
                "d": "Attach or remove user list customer types.",
                "h": "POST",
                "p": "customers/{customersId}/userListCustomerTypes:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateUserListCustomerTypesRequest",
                "res": "MutateUserListCustomerTypesResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "Optional."
                    },
                    {
                        "n": "operations",
                        "t": "array<UserListCustomerTypeOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "Optional."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "biddingDataExclusions",
        "path": "customers.biddingDataExclusions",
        "label": "Bidding Data Exclusions",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.biddingDataExclusions.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes data exclusions.",
                "h": "POST",
                "p": "customers/{customersId}/biddingDataExclusions:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateBiddingDataExclusionsRequest",
                "res": "MutateBiddingDataExclusionsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<BiddingDataExclusionOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "biddingSeasonalityAdjustments",
        "path": "customers.biddingSeasonalityAdjustments",
        "label": "Bidding Seasonality Adjustments",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.biddingSeasonalityAdjustments.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes seasonality adjustments.",
                "h": "POST",
                "p": "customers/{customersId}/biddingSeasonalityAdjustments:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateBiddingSeasonalityAdjustmentsRequest",
                "res": "MutateBiddingSeasonalityAdjustmentsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<BiddingSeasonalityAdjustmentOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "biddingStrategies",
        "path": "customers.biddingStrategies",
        "label": "Bidding Strategies",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.biddingStrategies.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes bidding strategies.",
                "h": "POST",
                "p": "customers/{customersId}/biddingStrategies:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateBiddingStrategiesRequest",
                "res": "MutateBiddingStrategiesResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<BiddingStrategyOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignAssets",
        "path": "customers.campaignAssets",
        "label": "Campaign Assets",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignAssets.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes campaign assets.",
                "h": "POST",
                "p": "customers/{customersId}/campaignAssets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignAssetsRequest",
                "res": "MutateCampaignAssetsResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignAssetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignAssetSets",
        "path": "customers.campaignAssetSets",
        "label": "Campaign Asset Sets",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignAssetSets.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes campaign asset sets.",
                "h": "POST",
                "p": "customers/{customersId}/campaignAssetSets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignAssetSetsRequest",
                "res": "MutateCampaignAssetSetsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignAssetSetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignBidModifiers",
        "path": "customers.campaignBidModifiers",
        "label": "Campaign Bid Modifiers",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignBidModifiers.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes campaign bid modifiers.",
                "h": "POST",
                "p": "customers/{customersId}/campaignBidModifiers:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignBidModifiersRequest",
                "res": "MutateCampaignBidModifiersResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignBidModifierOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignBudgets",
        "path": "customers.campaignBudgets",
        "label": "Campaign Budgets",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignBudgets.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes campaign budgets.",
                "h": "POST",
                "p": "customers/{customersId}/campaignBudgets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignBudgetsRequest",
                "res": "MutateCampaignBudgetsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<CampaignBudgetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignConversionGoals",
        "path": "customers.campaignConversionGoals",
        "label": "Campaign Conversion Goals",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignConversionGoals.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes campaign conversion goals.",
                "h": "POST",
                "p": "customers/{customersId}/campaignConversionGoals:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignConversionGoalsRequest",
                "res": "MutateCampaignConversionGoalsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignConversionGoalOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignCriteria",
        "path": "customers.campaignCriteria",
        "label": "Campaign Criteria",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignCriteria.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes criteria.",
                "h": "POST",
                "p": "customers/{customersId}/campaignCriteria:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignCriteriaRequest",
                "res": "MutateCampaignCriteriaResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignCriterionOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignCustomizers",
        "path": "customers.campaignCustomizers",
        "label": "Campaign Customizers",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignCustomizers.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes campaign customizers.",
                "h": "POST",
                "p": "customers/{customersId}/campaignCustomizers:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignCustomizersRequest",
                "res": "MutateCampaignCustomizersResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignCustomizerOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignDrafts",
        "path": "customers.campaignDrafts",
        "label": "Campaign Drafts",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignDrafts.listAsyncErrors",
                "m": "listAsyncErrors",
                "d": "Returns all errors that occurred during CampaignDraft promote.",
                "h": "GET",
                "p": "customers/{customersId}/campaignDrafts/{campaignDraftsId}:listAsyncErrors",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "campaignDrafts"
                    }
                ],
                "q": [
                    "pageSize",
                    "pageToken"
                ],
                "res": "ListCampaignDraftAsyncErrorsResponse",
                "f": [],
                "write": false
            },
            {
                "id": "googleads.customers.campaignDrafts.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes campaign drafts.",
                "h": "POST",
                "p": "customers/{customersId}/campaignDrafts:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignDraftsRequest",
                "res": "MutateCampaignDraftsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<CampaignDraftOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.campaignDrafts.promote",
                "m": "promote",
                "d": "Promotes the changes in a draft back to the base campaign.",
                "h": "POST",
                "p": "customers/{customersId}/campaignDrafts/{campaignDraftsId}:promote",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "campaignDraft",
                        "full": true,
                        "c": "campaignDrafts"
                    }
                ],
                "req": "PromoteCampaignDraftRequest",
                "res": "Operation",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but no Long Running Operation is created."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignGroups",
        "path": "customers.campaignGroups",
        "label": "Campaign Groups",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignGroups.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes campaign groups.",
                "h": "POST",
                "p": "customers/{customersId}/campaignGroups:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignGroupsRequest",
                "res": "MutateCampaignGroupsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignGroupOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignLabels",
        "path": "customers.campaignLabels",
        "label": "Campaign Labels",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignLabels.mutate",
                "m": "mutate",
                "d": "Creates and removes campaign-label relationships.",
                "h": "POST",
                "p": "customers/{customersId}/campaignLabels:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignLabelsRequest",
                "res": "MutateCampaignLabelsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignLabelOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaigns",
        "path": "customers.campaigns",
        "label": "Campaigns",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaigns.enablePMaxBrandGuidelines",
                "m": "enablePMaxBrandGuidelines",
                "d": "Enables Brand Guidelines for Performance Max campaigns.",
                "h": "POST",
                "p": "customers/{customersId}/campaigns:enablePMaxBrandGuidelines",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "EnablePMaxBrandGuidelinesRequest",
                "res": "EnablePMaxBrandGuidelinesResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<EnableOperation>",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.campaigns.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes campaigns.",
                "h": "POST",
                "p": "customers/{customersId}/campaigns:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignsRequest",
                "res": "MutateCampaignsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "campaignSharedSets",
        "path": "customers.campaignSharedSets",
        "label": "Campaign Shared Sets",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.campaignSharedSets.mutate",
                "m": "mutate",
                "d": "Creates or removes campaign shared sets.",
                "h": "POST",
                "p": "customers/{customersId}/campaignSharedSets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCampaignSharedSetsRequest",
                "res": "MutateCampaignSharedSetsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<CampaignSharedSetOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "experimentArms",
        "path": "customers.experimentArms",
        "label": "Experiment Arms",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.experimentArms.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes experiment arms.",
                "h": "POST",
                "p": "customers/{customersId}/experimentArms:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateExperimentArmsRequest",
                "res": "MutateExperimentArmsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<ExperimentArmOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "experiments",
        "path": "customers.experiments",
        "label": "Experiments",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.experiments.endExperiment",
                "m": "endExperiment",
                "d": "Immediately ends an experiment, changing the experiment's scheduled end date and without waiting for end of day.",
                "h": "POST",
                "p": "customers/{customersId}/experiments/{experimentsId}:endExperiment",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "experiment",
                        "full": true,
                        "c": "experiments"
                    }
                ],
                "req": "EndExperimentRequest",
                "res": "Empty",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.experiments.graduateExperiment",
                "m": "graduateExperiment",
                "d": "Graduates an experiment to a full campaign.",
                "h": "POST",
                "p": "customers/{customersId}/experiments/{experimentsId}:graduateExperiment",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "experiment",
                        "full": true,
                        "c": "experiments"
                    }
                ],
                "req": "GraduateExperimentRequest",
                "res": "Empty",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "campaignBudgetMappings",
                        "t": "array<CampaignBudgetMapping>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.experiments.listExperimentAsyncErrors",
                "m": "listExperimentAsyncErrors",
                "d": "Returns all errors that occurred during the last Experiment update (either scheduling or promotion).",
                "h": "GET",
                "p": "customers/{customersId}/experiments/{experimentsId}:listExperimentAsyncErrors",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "experiments"
                    }
                ],
                "q": [
                    "pageSize",
                    "pageToken"
                ],
                "res": "ListExperimentAsyncErrorsResponse",
                "f": [],
                "write": false
            },
            {
                "id": "googleads.customers.experiments.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes experiments.",
                "h": "POST",
                "p": "customers/{customersId}/experiments:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateExperimentsRequest",
                "res": "MutateExperimentsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<ExperimentOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.experiments.promoteExperiment",
                "m": "promoteExperiment",
                "d": "Promotes the trial campaign thus applying changes in the trial campaign to the base campaign.",
                "h": "POST",
                "p": "customers/{customersId}/experiments/{experimentsId}:promoteExperiment",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "experiments"
                    }
                ],
                "req": "PromoteExperimentRequest",
                "res": "Operation",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.experiments.scheduleExperiment",
                "m": "scheduleExperiment",
                "d": "Schedule an experiment.",
                "h": "POST",
                "p": "customers/{customersId}/experiments/{experimentsId}:scheduleExperiment",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "experiments"
                    }
                ],
                "req": "ScheduleExperimentRequest",
                "res": "Operation",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "Goals",
        "path": "customers.Goals",
        "label": "Goals",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.Goals.mutate",
                "m": "mutate",
                "d": "Create or update goals.",
                "h": "POST",
                "p": "customers/{customersId}/Goals:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateGoalsRequest",
                "res": "MutateGoalsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "Optional."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "Optional."
                    },
                    {
                        "n": "operations",
                        "t": "array<GoalOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "sharedCriteria",
        "path": "customers.sharedCriteria",
        "label": "Shared Criteria",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.sharedCriteria.mutate",
                "m": "mutate",
                "d": "Creates or removes shared criteria.",
                "h": "POST",
                "p": "customers/{customersId}/sharedCriteria:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateSharedCriteriaRequest",
                "res": "MutateSharedCriteriaResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<SharedCriterionOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "sharedSets",
        "path": "customers.sharedSets",
        "label": "Shared Sets",
        "group": "campaigns",
        "methods": [
            {
                "id": "googleads.customers.sharedSets.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes shared sets.",
                "h": "POST",
                "p": "customers/{customersId}/sharedSets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateSharedSetsRequest",
                "res": "MutateSharedSetsResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<SharedSetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adGroupAdLabels",
        "path": "customers.adGroupAdLabels",
        "label": "Ad Group Ad Labels",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroupAdLabels.mutate",
                "m": "mutate",
                "d": "Creates and removes ad group ad labels.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupAdLabels:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupAdLabelsRequest",
                "res": "MutateAdGroupAdLabelsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<AdGroupAdLabelOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adGroupAds",
        "path": "customers.adGroupAds",
        "label": "Ad Group Ads",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroupAds.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes ads.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupAds:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupAdsRequest",
                "res": "MutateAdGroupAdsResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<AdGroupAdOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.adGroupAds.removeAutomaticallyCreatedAssets",
                "m": "removeAutomaticallyCreatedAssets",
                "d": "Remove text customization (formerly automatically created assets) from an ad.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupAds/{adGroupAdsId}:removeAutomaticallyCreatedAssets",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "adGroupAd",
                        "full": true,
                        "c": "adGroupAds"
                    }
                ],
                "req": "RemoveAutomaticallyCreatedAssetsRequest",
                "res": "Empty",
                "f": [
                    {
                        "n": "assetsWithFieldType",
                        "t": "array<AssetsWithFieldType>",
                        "d": "Required."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "adGroupAssets",
        "path": "customers.adGroupAssets",
        "label": "Ad Group Assets",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroupAssets.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes ad group assets.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupAssets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupAssetsRequest",
                "res": "MutateAdGroupAssetsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<AdGroupAssetOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adGroupAssetSets",
        "path": "customers.adGroupAssetSets",
        "label": "Ad Group Asset Sets",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroupAssetSets.mutate",
                "m": "mutate",
                "d": "Creates, or removes ad group asset sets.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupAssetSets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupAssetSetsRequest",
                "res": "MutateAdGroupAssetSetsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<AdGroupAssetSetOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adGroupBidModifiers",
        "path": "customers.adGroupBidModifiers",
        "label": "Ad Group Bid Modifiers",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroupBidModifiers.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes ad group bid modifiers.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupBidModifiers:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupBidModifiersRequest",
                "res": "MutateAdGroupBidModifiersResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<AdGroupBidModifierOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adGroupCriteria",
        "path": "customers.adGroupCriteria",
        "label": "Ad Group Criteria",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroupCriteria.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes criteria.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupCriteria:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupCriteriaRequest",
                "res": "MutateAdGroupCriteriaResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<AdGroupCriterionOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "AdGroupCriterionCustomizers",
        "path": "customers.AdGroupCriterionCustomizers",
        "label": "Ad Group Criterion Customizers",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.AdGroupCriterionCustomizers.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes ad group criterion customizers.",
                "h": "POST",
                "p": "customers/{customersId}/AdGroupCriterionCustomizers:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupCriterionCustomizersRequest",
                "res": "MutateAdGroupCriterionCustomizersResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<AdGroupCriterionCustomizerOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adGroupCriterionLabels",
        "path": "customers.adGroupCriterionLabels",
        "label": "Ad Group Criterion Labels",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroupCriterionLabels.mutate",
                "m": "mutate",
                "d": "Creates and removes ad group criterion labels.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupCriterionLabels:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupCriterionLabelsRequest",
                "res": "MutateAdGroupCriterionLabelsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<AdGroupCriterionLabelOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adGroupCustomizers",
        "path": "customers.adGroupCustomizers",
        "label": "Ad Group Customizers",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroupCustomizers.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes ad group customizers.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupCustomizers:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupCustomizersRequest",
                "res": "MutateAdGroupCustomizersResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<AdGroupCustomizerOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adGroupLabels",
        "path": "customers.adGroupLabels",
        "label": "Ad Group Labels",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroupLabels.mutate",
                "m": "mutate",
                "d": "Creates and removes ad group labels.",
                "h": "POST",
                "p": "customers/{customersId}/adGroupLabels:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupLabelsRequest",
                "res": "MutateAdGroupLabelsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<AdGroupLabelOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adGroups",
        "path": "customers.adGroups",
        "label": "Ad Groups",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adGroups.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes ad groups.",
                "h": "POST",
                "p": "customers/{customersId}/adGroups:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdGroupsRequest",
                "res": "MutateAdGroupsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<AdGroupOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "adParameters",
        "path": "customers.adParameters",
        "label": "Ad Parameters",
        "group": "ad-groups",
        "methods": [
            {
                "id": "googleads.customers.adParameters.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes ad parameters.",
                "h": "POST",
                "p": "customers/{customersId}/adParameters:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdParametersRequest",
                "res": "MutateAdParametersResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<AdParameterOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "assetGenerations",
        "path": "customers.assetGenerations",
        "label": "Asset Generations (AI text / image)",
        "group": "assets",
        "methods": [
            {
                "id": "googleads.customers.assetGenerations.generateImages",
                "m": "generateImages",
                "d": "Uses generative AI to generate images that can be used as assets in a campaign.",
                "h": "POST",
                "p": "customers/{customersId}/assetGenerations:generateImages",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateImagesRequest",
                "res": "GenerateImagesResponse",
                "f": [
                    {
                        "n": "finalUrlGeneration",
                        "t": "FinalUrlImageGenerationInput",
                        "d": "Optional."
                    },
                    {
                        "n": "freeformGeneration",
                        "t": "FreeformImageGenerationInput",
                        "d": "Optional."
                    },
                    {
                        "n": "advertisingChannelType",
                        "t": "string",
                        "d": "Optional.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "SEARCH",
                            "DISPLAY",
                            "SHOPPING",
                            "HOTEL",
                            "VIDEO",
                            "MULTI_CHANNEL",
                            "LOCAL",
                            "SMART",
                            "PERFORMANCE_MAX",
                            "LOCAL_SERVICES",
                            "TRAVEL",
                            "DEMAND_GEN"
                        ]
                    },
                    {
                        "n": "assetFieldTypes",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "productRecontextGeneration",
                        "t": "ProductRecontextGenerationImageInput",
                        "d": "Optional."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.customers.assetGenerations.generateText",
                "m": "generateText",
                "d": "Uses generative AI to generate text that can be used as assets in a campaign.",
                "h": "POST",
                "p": "customers/{customersId}/assetGenerations:generateText",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateTextRequest",
                "res": "GenerateTextResponse",
                "f": [
                    {
                        "n": "keywords",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "freeformPrompt",
                        "t": "string",
                        "d": "Optional."
                    },
                    {
                        "n": "existingGenerationContext",
                        "t": "AssetGenerationExistingContext",
                        "d": "Optional."
                    },
                    {
                        "n": "assetFieldTypes",
                        "t": "array<string>",
                        "d": "Required."
                    },
                    {
                        "n": "finalUrl",
                        "t": "string",
                        "d": "Optional."
                    },
                    {
                        "n": "advertisingChannelType",
                        "t": "string",
                        "d": "Optional.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "SEARCH",
                            "DISPLAY",
                            "SHOPPING",
                            "HOTEL",
                            "VIDEO",
                            "MULTI_CHANNEL",
                            "LOCAL",
                            "SMART",
                            "PERFORMANCE_MAX",
                            "LOCAL_SERVICES",
                            "TRAVEL",
                            "DEMAND_GEN"
                        ]
                    }
                ],
                "write": false
            }
        ]
    },
    {
        "r": "assetGroupAssets",
        "path": "customers.assetGroupAssets",
        "label": "Asset Group Assets",
        "group": "assets",
        "methods": [
            {
                "id": "googleads.customers.assetGroupAssets.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes asset group assets.",
                "h": "POST",
                "p": "customers/{customersId}/assetGroupAssets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAssetGroupAssetsRequest",
                "res": "MutateAssetGroupAssetsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<AssetGroupAssetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "assetGroupListingGroupFilters",
        "path": "customers.assetGroupListingGroupFilters",
        "label": "Asset Group Listing Group Filters",
        "group": "assets",
        "methods": [
            {
                "id": "googleads.customers.assetGroupListingGroupFilters.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes asset group listing group filters.",
                "h": "POST",
                "p": "customers/{customersId}/assetGroupListingGroupFilters:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAssetGroupListingGroupFiltersRequest",
                "res": "MutateAssetGroupListingGroupFiltersResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<AssetGroupListingGroupFilterOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "assetGroups",
        "path": "customers.assetGroups",
        "label": "Asset Groups",
        "group": "assets",
        "methods": [
            {
                "id": "googleads.customers.assetGroups.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes asset groups.",
                "h": "POST",
                "p": "customers/{customersId}/assetGroups:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAssetGroupsRequest",
                "res": "MutateAssetGroupsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<AssetGroupOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "assetGroupSignals",
        "path": "customers.assetGroupSignals",
        "label": "Asset Group Signals",
        "group": "assets",
        "methods": [
            {
                "id": "googleads.customers.assetGroupSignals.mutate",
                "m": "mutate",
                "d": "Creates or removes asset group signals.",
                "h": "POST",
                "p": "customers/{customersId}/assetGroupSignals:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAssetGroupSignalsRequest",
                "res": "MutateAssetGroupSignalsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<AssetGroupSignalOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "assets",
        "path": "customers.assets",
        "label": "Assets",
        "group": "assets",
        "methods": [
            {
                "id": "googleads.customers.assets.mutate",
                "m": "mutate",
                "d": "Creates assets.",
                "h": "POST",
                "p": "customers/{customersId}/assets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAssetsRequest",
                "res": "MutateAssetsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<AssetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "assetSetAssets",
        "path": "customers.assetSetAssets",
        "label": "Asset Set Assets",
        "group": "assets",
        "methods": [
            {
                "id": "googleads.customers.assetSetAssets.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes asset set assets.",
                "h": "POST",
                "p": "customers/{customersId}/assetSetAssets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAssetSetAssetsRequest",
                "res": "MutateAssetSetAssetsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<AssetSetAssetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "assetSets",
        "path": "customers.assetSets",
        "label": "Asset Sets",
        "group": "assets",
        "methods": [
            {
                "id": "googleads.customers.assetSets.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes asset sets.",
                "h": "POST",
                "p": "customers/{customersId}/assetSets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAssetSetsRequest",
                "res": "MutateAssetSetsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<AssetSetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "youTubeVideoUploads",
        "path": "customers.youTubeVideoUploads",
        "label": "YouTube Video Uploads",
        "group": "assets",
        "methods": [
            {
                "id": "googleads.media.upload",
                "m": "create",
                "a": [
                    "upload"
                ],
                "d": "Uploads a video to Google-managed or advertiser owned (brand) YouTube channel.",
                "h": "POST",
                "p": "customers/{customersId}/youTubeVideoUploads:create",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "CreateYouTubeVideoUploadRequest",
                "res": "CreateYouTubeVideoUploadResponse",
                "f": [
                    {
                        "n": "youTubeVideoUpload",
                        "t": "YouTubeVideoUpload",
                        "d": "Required."
                    }
                ],
                "media": {
                    "accept": [
                        "*/*"
                    ],
                    "resumable": "/resumable/upload/v26/customers/{+customerId}/youTubeVideoUploads:create",
                    "simple": "/upload/v26/customers/{+customerId}/youTubeVideoUploads:create",
                    "maxBytes": 5368709120
                },
                "write": true
            },
            {
                "id": "googleads.customers.youTubeVideoUploads.remove",
                "m": "remove",
                "d": "Removes YouTube videos uploaded using this API.",
                "h": "POST",
                "p": "customers/{customersId}/youTubeVideoUploads:remove",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "RemoveYouTubeVideoUploadRequest",
                "res": "RemoveYouTubeVideoUploadResponse",
                "f": [
                    {
                        "n": "resourceNames",
                        "t": "array<string>",
                        "d": "The resource names of the YouTube video uploads to be removed."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.youTubeVideoUploads.update",
                "m": "update",
                "d": "Updates YouTube video's metadata, but only for videos uploaded using this API.",
                "h": "POST",
                "p": "customers/{customersId}/youTubeVideoUploads:update",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "UpdateYouTubeVideoUploadRequest",
                "res": "UpdateYouTubeVideoUploadResponse",
                "f": [
                    {
                        "n": "youTubeVideoUpload",
                        "t": "YouTubeVideoUpload",
                        "d": "Required."
                    },
                    {
                        "n": "updateMask",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "audiences",
        "path": "customers.audiences",
        "label": "Audiences",
        "group": "audiences",
        "methods": [
            {
                "id": "googleads.customers.audiences.mutate",
                "m": "mutate",
                "d": "Creates audiences.",
                "h": "POST",
                "p": "customers/{customersId}/audiences:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAudiencesRequest",
                "res": "MutateAudiencesResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<AudienceOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customAudiences",
        "path": "customers.customAudiences",
        "label": "Custom Audiences",
        "group": "audiences",
        "methods": [
            {
                "id": "googleads.customers.customAudiences.mutate",
                "m": "mutate",
                "d": "Creates or updates custom audiences.",
                "h": "POST",
                "p": "customers/{customersId}/customAudiences:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomAudiencesRequest",
                "res": "MutateCustomAudiencesResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<CustomAudienceOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customInterests",
        "path": "customers.customInterests",
        "label": "Custom Interests",
        "group": "audiences",
        "methods": [
            {
                "id": "googleads.customers.customInterests.mutate",
                "m": "mutate",
                "d": "Creates or updates custom interests.",
                "h": "POST",
                "p": "customers/{customersId}/customInterests:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomInterestsRequest",
                "res": "MutateCustomInterestsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<CustomInterestOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "remarketingActions",
        "path": "customers.remarketingActions",
        "label": "Remarketing Actions",
        "group": "audiences",
        "methods": [
            {
                "id": "googleads.customers.remarketingActions.mutate",
                "m": "mutate",
                "d": "Creates or updates remarketing actions.",
                "h": "POST",
                "p": "customers/{customersId}/remarketingActions:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateRemarketingActionsRequest",
                "res": "MutateRemarketingActionsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<RemarketingActionOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "userLists",
        "path": "customers.userLists",
        "label": "User Lists",
        "group": "audiences",
        "methods": [
            {
                "id": "googleads.customers.userLists.mutate",
                "m": "mutate",
                "d": "Creates or updates user lists.",
                "h": "POST",
                "p": "customers/{customersId}/userLists:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateUserListsRequest",
                "res": "MutateUserListsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<UserListOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "conversionActions",
        "path": "customers.conversionActions",
        "label": "Conversion Actions",
        "group": "conversions",
        "methods": [
            {
                "id": "googleads.customers.conversionActions.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes conversion actions.",
                "h": "POST",
                "p": "customers/{customersId}/conversionActions:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateConversionActionsRequest",
                "res": "MutateConversionActionsResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<ConversionActionOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "conversionCustomVariables",
        "path": "customers.conversionCustomVariables",
        "label": "Conversion Custom Variables",
        "group": "conversions",
        "methods": [
            {
                "id": "googleads.customers.conversionCustomVariables.mutate",
                "m": "mutate",
                "d": "Creates or updates conversion custom variables.",
                "h": "POST",
                "p": "customers/{customersId}/conversionCustomVariables:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateConversionCustomVariablesRequest",
                "res": "MutateConversionCustomVariablesResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<ConversionCustomVariableOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "conversionValueRules",
        "path": "customers.conversionValueRules",
        "label": "Conversion Value Rules",
        "group": "conversions",
        "methods": [
            {
                "id": "googleads.customers.conversionValueRules.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes conversion value rules.",
                "h": "POST",
                "p": "customers/{customersId}/conversionValueRules:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateConversionValueRulesRequest",
                "res": "MutateConversionValueRulesResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<ConversionValueRuleOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "conversionValueRuleSets",
        "path": "customers.conversionValueRuleSets",
        "label": "Conversion Value Rule Sets",
        "group": "conversions",
        "methods": [
            {
                "id": "googleads.customers.conversionValueRuleSets.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes conversion value rule sets.",
                "h": "POST",
                "p": "customers/{customersId}/conversionValueRuleSets:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateConversionValueRuleSetsRequest",
                "res": "MutateConversionValueRuleSetsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<ConversionValueRuleSetOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "offlineUserDataJobs",
        "path": "customers.offlineUserDataJobs",
        "label": "Offline User Data Jobs",
        "group": "conversions",
        "methods": [
            {
                "id": "googleads.customers.offlineUserDataJobs.addOperations",
                "m": "addOperations",
                "d": "Adds operations to the offline user data job.",
                "h": "POST",
                "p": "customers/{customersId}/offlineUserDataJobs/{offlineUserDataJobsId}:addOperations",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "offlineUserDataJobs"
                    }
                ],
                "req": "AddOfflineUserDataJobOperationsRequest",
                "res": "AddOfflineUserDataJobOperationsResponse",
                "f": [
                    {
                        "n": "enablePartialFailure",
                        "t": "boolean",
                        "d": "True to enable partial failure for the offline user data job."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "enableWarnings",
                        "t": "boolean",
                        "d": "True to enable warnings for the offline user data job."
                    },
                    {
                        "n": "operations",
                        "t": "array<OfflineUserDataJobOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.offlineUserDataJobs.create",
                "m": "create",
                "d": "Creates an offline user data job.",
                "h": "POST",
                "p": "customers/{customersId}/offlineUserDataJobs:create",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "CreateOfflineUserDataJobRequest",
                "res": "CreateOfflineUserDataJobResponse",
                "f": [
                    {
                        "n": "enableMatchRateRangePreview",
                        "t": "boolean",
                        "d": "If true, match rate range for the offline user data job is calculated and made available in the resource."
                    },
                    {
                        "n": "job",
                        "t": "OfflineUserDataJob",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.offlineUserDataJobs.run",
                "m": "run",
                "d": "Runs the offline user data job.",
                "h": "POST",
                "p": "customers/{customersId}/offlineUserDataJobs/{offlineUserDataJobsId}:run",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "offlineUserDataJobs"
                    }
                ],
                "req": "RunOfflineUserDataJobRequest",
                "res": "Operation",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "batchJobs",
        "path": "customers.batchJobs",
        "label": "Batch Jobs",
        "group": "automation",
        "methods": [
            {
                "id": "googleads.customers.batchJobs.addOperations",
                "m": "addOperations",
                "d": "Add operations to the batch job.",
                "h": "POST",
                "p": "customers/{customersId}/batchJobs/{batchJobsId}:addOperations",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "batchJobs"
                    }
                ],
                "req": "AddBatchJobOperationsRequest",
                "res": "AddBatchJobOperationsResponse",
                "f": [
                    {
                        "n": "sequenceToken",
                        "t": "string",
                        "d": "A token used to enforce sequencing."
                    },
                    {
                        "n": "mutateOperations",
                        "t": "array<MutateOperation>",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.batchJobs.listResults",
                "m": "listResults",
                "d": "Returns the results of the batch job.",
                "h": "GET",
                "p": "customers/{customersId}/batchJobs/{batchJobsId}:listResults",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "batchJobs"
                    }
                ],
                "q": [
                    "pageSize",
                    "pageToken",
                    "responseContentType"
                ],
                "res": "ListBatchJobResultsResponse",
                "f": [],
                "write": false
            },
            {
                "id": "googleads.customers.batchJobs.mutate",
                "m": "mutate",
                "d": "Mutates a batch job.",
                "h": "POST",
                "p": "customers/{customersId}/batchJobs:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateBatchJobRequest",
                "res": "MutateBatchJobResponse",
                "f": [
                    {
                        "n": "operation",
                        "t": "BatchJobOperation",
                        "d": "Required."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.batchJobs.run",
                "m": "run",
                "d": "Runs the batch job.",
                "h": "POST",
                "p": "customers/{customersId}/batchJobs/{batchJobsId}:run",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "batchJobs"
                    }
                ],
                "req": "RunBatchJobRequest",
                "res": "Operation",
                "f": [],
                "write": true
            }
        ]
    },
    {
        "r": "operations",
        "path": "customers.operations",
        "label": "Long-running Operations",
        "group": "automation",
        "methods": [
            {
                "id": "googleads.customers.operations.cancel",
                "m": "cancel",
                "d": "Starts asynchronous cancellation on a long-running operation.",
                "h": "POST",
                "p": "customers/{customersId}/operations/{operationsId}:cancel",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "name",
                        "full": true,
                        "c": "operations"
                    }
                ],
                "req": "CancelOperationRequest",
                "res": "Empty",
                "f": [],
                "write": true
            },
            {
                "id": "googleads.customers.operations.delete",
                "m": "delete",
                "d": "Deletes a long-running operation.",
                "h": "DELETE",
                "p": "customers/{customersId}/operations/{operationsId}",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "name",
                        "full": true,
                        "c": "operations"
                    }
                ],
                "res": "Empty",
                "f": [],
                "write": true
            },
            {
                "id": "googleads.customers.operations.get",
                "m": "get",
                "d": "Gets the latest state of a long-running operation.",
                "h": "GET",
                "p": "customers/{customersId}/operations/{operationsId}",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "name",
                        "full": true,
                        "c": "operations"
                    }
                ],
                "res": "Operation",
                "f": [],
                "write": false
            },
            {
                "id": "googleads.customers.operations.list",
                "m": "list",
                "d": "Lists operations that match the specified filter in the request.",
                "h": "GET",
                "p": "customers/{customersId}/operations",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "q": [
                    "pageToken",
                    "pageSize",
                    "returnPartialSuccess",
                    "filter"
                ],
                "res": "ListOperationsResponse",
                "f": [],
                "write": false
            },
            {
                "id": "googleads.customers.operations.wait",
                "m": "wait",
                "d": "Waits until the specified long-running operation is done or reaches at most a specified timeout, returning the latest state.",
                "h": "POST",
                "p": "customers/{customersId}/operations/{operationsId}:wait",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "name",
                        "full": true,
                        "c": "operations"
                    }
                ],
                "req": "WaitOperationRequest",
                "res": "Operation",
                "f": [
                    {
                        "n": "timeout",
                        "t": "string",
                        "d": "The maximum duration to wait before timing out."
                    }
                ],
                "write": false
            }
        ]
    },
    {
        "r": "recommendations",
        "path": "customers.recommendations",
        "label": "Recommendations",
        "group": "automation",
        "methods": [
            {
                "id": "googleads.customers.recommendations.apply",
                "m": "apply",
                "d": "Applies given recommendations with corresponding apply parameters.",
                "h": "POST",
                "p": "customers/{customersId}/recommendations:apply",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "ApplyRecommendationRequest",
                "res": "ApplyRecommendationResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<ApplyRecommendationOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.recommendations.dismiss",
                "m": "dismiss",
                "d": "Dismisses given recommendations.",
                "h": "POST",
                "p": "customers/{customersId}/recommendations:dismiss",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "DismissRecommendationRequest",
                "res": "DismissRecommendationResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<GoogleAdsGoogleadsV26Services_DismissRecommendationRequest_DismissRecommendationOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.recommendations.generate",
                "m": "generate",
                "d": "Generates Recommendations based off the requested recommendation_types.",
                "h": "POST",
                "p": "customers/{customersId}/recommendations:generate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "GenerateRecommendationsRequest",
                "res": "GenerateRecommendationsResponse",
                "f": [
                    {
                        "n": "isNewCustomer",
                        "t": "boolean",
                        "d": "Optional."
                    },
                    {
                        "n": "adGroupInfo",
                        "t": "array<GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_AdGroupInfo>",
                        "d": "Optional."
                    },
                    {
                        "n": "targetPartnerSearchNetwork",
                        "t": "boolean",
                        "d": "Optional."
                    },
                    {
                        "n": "merchantCenterAccountId",
                        "t": "string",
                        "d": "Optional."
                    },
                    {
                        "n": "campaignImageAssetCount",
                        "t": "integer",
                        "d": "Optional."
                    },
                    {
                        "n": "advertisingChannelType",
                        "t": "string",
                        "d": "Required.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "SEARCH",
                            "DISPLAY",
                            "SHOPPING",
                            "HOTEL",
                            "VIDEO",
                            "MULTI_CHANNEL",
                            "LOCAL",
                            "SMART",
                            "PERFORMANCE_MAX",
                            "LOCAL_SERVICES",
                            "TRAVEL",
                            "DEMAND_GEN"
                        ]
                    },
                    {
                        "n": "positiveLocationsIds",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "countryCodes",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "campaignCallAssetCount",
                        "t": "integer",
                        "d": "Optional."
                    },
                    {
                        "n": "recommendationTypes",
                        "t": "array<string>",
                        "d": "Required."
                    },
                    {
                        "n": "negativeLocationsIds",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "biddingInfo",
                        "t": "GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_BiddingInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "campaignSitelinkCount",
                        "t": "integer",
                        "d": "Optional."
                    },
                    {
                        "n": "targetContentNetwork",
                        "t": "boolean",
                        "d": "Optional."
                    },
                    {
                        "n": "conversionTrackingStatus",
                        "t": "string",
                        "d": "Optional.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "NOT_CONVERSION_TRACKED",
                            "CONVERSION_TRACKING_MANAGED_BY_SELF",
                            "CONVERSION_TRACKING_MANAGED_BY_THIS_MANAGER",
                            "CONVERSION_TRACKING_MANAGED_BY_ANOTHER_MANAGER"
                        ]
                    },
                    {
                        "n": "assetGroupInfo",
                        "t": "array<GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_AssetGroupInfo>",
                        "d": "Optional."
                    },
                    {
                        "n": "languageCodes",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "budgetInfo",
                        "t": "GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_BudgetInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "seedInfo",
                        "t": "GoogleAdsGoogleadsV26Services_GenerateRecommendationsRequest_SeedInfo",
                        "d": "Optional."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "recommendationSubscriptions",
        "path": "customers.recommendationSubscriptions",
        "label": "Recommendation Subscriptions",
        "group": "automation",
        "methods": [
            {
                "id": "googleads.customers.recommendationSubscriptions.mutateRecommendationSubscription",
                "m": "mutateRecommendationSubscription",
                "d": "Mutates given subscription with corresponding apply parameters.",
                "h": "POST",
                "p": "customers/{customersId}/recommendationSubscriptions:mutateRecommendationSubscription",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateRecommendationSubscriptionRequest",
                "res": "MutateRecommendationSubscriptionResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<RecommendationSubscriptionOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "localServices",
        "path": "customers.localServices",
        "label": "Local Services",
        "group": "local-services",
        "methods": [
            {
                "id": "googleads.customers.localServices.appendLeadConversation",
                "m": "appendLeadConversation",
                "d": "RPC to append Local Services Lead Conversation resources to Local Services Lead resources.",
                "h": "POST",
                "p": "customers/{customersId}/localServices:appendLeadConversation",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "AppendLeadConversationRequest",
                "res": "AppendLeadConversationResponse",
                "f": [
                    {
                        "n": "conversations",
                        "t": "array<Conversation>",
                        "d": "Required."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "localServicesLeads",
        "path": "customers.localServicesLeads",
        "label": "Local Services Leads",
        "group": "local-services",
        "methods": [
            {
                "id": "googleads.customers.localServicesLeads.provideLeadFeedback",
                "m": "provideLeadFeedback",
                "d": "RPC to provide feedback on Local Services Lead resources.",
                "h": "POST",
                "p": "customers/{customersId}/localServicesLeads/{localServicesLeadsId}:provideLeadFeedback",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "localServicesLeads"
                    }
                ],
                "req": "ProvideLeadFeedbackRequest",
                "res": "ProvideLeadFeedbackResponse",
                "f": [
                    {
                        "n": "surveyAnswer",
                        "t": "string",
                        "d": "Required.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "VERY_SATISFIED",
                            "SATISFIED",
                            "NEUTRAL",
                            "DISSATISFIED",
                            "VERY_DISSATISFIED"
                        ]
                    },
                    {
                        "n": "surveyDissatisfied",
                        "t": "SurveyDissatisfied",
                        "d": "Details about various factors for not being satisfied with the lead."
                    },
                    {
                        "n": "surveySatisfied",
                        "t": "SurveySatisfied",
                        "d": "Details about various factors for being satisfied with the lead."
                    }
                ],
                "write": true
            }
        ]
    },
    {
        "r": "googleAds",
        "path": "customers.googleAds",
        "label": "Google Ads Service (GAQL search / grouped mutate)",
        "group": "reporting",
        "methods": [
            {
                "id": "googleads.customers.googleAds.mutate",
                "m": "mutate",
                "d": "Executes mutate and actions operations.",
                "h": "POST",
                "p": "customers/{customersId}/googleAds:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateGoogleAdsRequest",
                "res": "MutateGoogleAdsResponse",
                "f": [
                    {
                        "n": "mutateOperations",
                        "t": "array<MutateOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.googleAds.search",
                "m": "search",
                "d": "Returns all rows that match the search query.",
                "h": "POST",
                "p": "customers/{customersId}/googleAds:search",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "SearchGoogleAdsRequest",
                "res": "SearchGoogleAdsResponse",
                "f": [
                    {
                        "n": "pageSize",
                        "t": "integer",
                        "d": "This field is deprecated and will be removed in a future version of the API."
                    },
                    {
                        "n": "query",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "pageToken",
                        "t": "string",
                        "d": "Token of the page to retrieve."
                    },
                    {
                        "n": "searchSettings",
                        "t": "SearchSettings",
                        "d": "Settings that allow users to specify request count, summary row, and results behavior."
                    }
                ],
                "paged": true,
                "write": false,
                "validate": true
            },
            {
                "id": "googleads.customers.googleAds.searchStream",
                "m": "searchStream",
                "d": "Returns all rows that match the search stream query.",
                "h": "POST",
                "p": "customers/{customersId}/googleAds:searchStream",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "SearchGoogleAdsStreamRequest",
                "res": "SearchGoogleAdsStreamResponse",
                "f": [
                    {
                        "n": "query",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "summaryRowSetting",
                        "t": "string",
                        "d": "Determines whether a summary row will be returned.",
                        "e": [
                            "UNSPECIFIED",
                            "UNKNOWN",
                            "NO_SUMMARY_ROW",
                            "SUMMARY_ROW_WITH_RESULTS",
                            "SUMMARY_ROW_ONLY"
                        ]
                    }
                ],
                "write": false
            }
        ]
    },
    {
        "r": "keywordPlanAdGroupKeywords",
        "path": "customers.keywordPlanAdGroupKeywords",
        "label": "Keyword Plan Ad Group Keywords",
        "group": "planning",
        "methods": [
            {
                "id": "googleads.customers.keywordPlanAdGroupKeywords.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes Keyword Plan ad group keywords.",
                "h": "POST",
                "p": "customers/{customersId}/keywordPlanAdGroupKeywords:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateKeywordPlanAdGroupKeywordsRequest",
                "res": "MutateKeywordPlanAdGroupKeywordsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<KeywordPlanAdGroupKeywordOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "keywordPlanAdGroups",
        "path": "customers.keywordPlanAdGroups",
        "label": "Keyword Plan Ad Groups",
        "group": "planning",
        "methods": [
            {
                "id": "googleads.customers.keywordPlanAdGroups.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes Keyword Plan ad groups.",
                "h": "POST",
                "p": "customers/{customersId}/keywordPlanAdGroups:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateKeywordPlanAdGroupsRequest",
                "res": "MutateKeywordPlanAdGroupsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<KeywordPlanAdGroupOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "keywordPlanCampaignKeywords",
        "path": "customers.keywordPlanCampaignKeywords",
        "label": "Keyword Plan Campaign Keywords",
        "group": "planning",
        "methods": [
            {
                "id": "googleads.customers.keywordPlanCampaignKeywords.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes Keyword Plan campaign keywords.",
                "h": "POST",
                "p": "customers/{customersId}/keywordPlanCampaignKeywords:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateKeywordPlanCampaignKeywordsRequest",
                "res": "MutateKeywordPlanCampaignKeywordsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "operations",
                        "t": "array<KeywordPlanCampaignKeywordOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "keywordPlanCampaigns",
        "path": "customers.keywordPlanCampaigns",
        "label": "Keyword Plan Campaigns",
        "group": "planning",
        "methods": [
            {
                "id": "googleads.customers.keywordPlanCampaigns.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes Keyword Plan campaigns.",
                "h": "POST",
                "p": "customers/{customersId}/keywordPlanCampaigns:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateKeywordPlanCampaignsRequest",
                "res": "MutateKeywordPlanCampaignsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<KeywordPlanCampaignOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "keywordPlans",
        "path": "customers.keywordPlans",
        "label": "Keyword Plans",
        "group": "planning",
        "methods": [
            {
                "id": "googleads.customers.keywordPlans.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes keyword plans.",
                "h": "POST",
                "p": "customers/{customersId}/keywordPlans:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateKeywordPlansRequest",
                "res": "MutateKeywordPlansResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<KeywordPlanOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "planning",
        "path": "v26",
        "label": "Planning & benchmarks (API root, no customer)",
        "group": "planning",
        "methods": [
            {
                "id": "googleads.generateConversionRates",
                "m": "generateConversionRates",
                "d": "Returns a collection of conversion rate suggestions for supported plannable products.",
                "h": "POST",
                "p": "generateConversionRates",
                "params": [],
                "req": "GenerateConversionRatesRequest",
                "res": "GenerateConversionRatesResponse",
                "f": [
                    {
                        "n": "customerReachGroup",
                        "t": "string",
                        "d": "The name of the customer being planned for."
                    },
                    {
                        "n": "reachApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "customerId",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.listBenchmarksAvailableDates",
                "m": "listBenchmarksAvailableDates",
                "d": "Returns a date range that supports benchmarks.",
                "h": "POST",
                "p": "listBenchmarksAvailableDates",
                "params": [],
                "req": "ListBenchmarksAvailableDatesRequest",
                "res": "ListBenchmarksAvailableDatesResponse",
                "f": [
                    {
                        "n": "applicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Additional information on the application issuing the request."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.listBenchmarksLocations",
                "m": "listBenchmarksLocations",
                "d": "Returns the list of locations that support benchmarks (for example, countries).",
                "h": "POST",
                "p": "listBenchmarksLocations",
                "params": [],
                "req": "ListBenchmarksLocationsRequest",
                "res": "ListBenchmarksLocationsResponse",
                "f": [
                    {
                        "n": "applicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Additional information on the application issuing the request."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.listBenchmarksProducts",
                "m": "listBenchmarksProducts",
                "d": "Returns the list of products that supports benchmarks.",
                "h": "POST",
                "p": "listBenchmarksProducts",
                "params": [],
                "req": "ListBenchmarksProductsRequest",
                "res": "ListBenchmarksProductsResponse",
                "f": [
                    {
                        "n": "applicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Additional information on the application issuing the request."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.listBenchmarksSources",
                "m": "listBenchmarksSources",
                "d": "Returns the list of benchmarks sources (for example, Industry Verticals).",
                "h": "POST",
                "p": "listBenchmarksSources",
                "params": [],
                "req": "ListBenchmarksSourcesRequest",
                "res": "ListBenchmarksSourcesResponse",
                "f": [
                    {
                        "n": "benchmarksSources",
                        "t": "array<string>",
                        "d": "Required."
                    },
                    {
                        "n": "applicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Additional information on the application issuing the request."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.listPlannableLocations",
                "m": "listPlannableLocations",
                "d": "Returns the list of plannable locations (for example, countries).",
                "h": "POST",
                "p": "listPlannableLocations",
                "params": [],
                "req": "ListPlannableLocationsRequest",
                "res": "ListPlannableLocationsResponse",
                "f": [
                    {
                        "n": "reachApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.listPlannableProducts",
                "m": "listPlannableProducts",
                "d": "Returns the list of per-location plannable YouTube ad formats with allowed targeting.",
                "h": "POST",
                "p": "listPlannableProducts",
                "params": [],
                "req": "ListPlannableProductsRequest",
                "res": "ListPlannableProductsResponse",
                "f": [
                    {
                        "n": "reachApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "plannableLocationId",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.listPlannableUserInterests",
                "m": "listPlannableUserInterests",
                "d": "Returns the list of plannable user interests.",
                "h": "POST",
                "p": "listPlannableUserInterests",
                "params": [],
                "req": "ListPlannableUserInterestsRequest",
                "res": "ListPlannableUserInterestsResponse",
                "f": [
                    {
                        "n": "userInterestTaxonomyTypes",
                        "t": "array<string>",
                        "d": "Optional."
                    },
                    {
                        "n": "customerId",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "pathQuery",
                        "t": "string",
                        "d": "A filter by user interest path."
                    },
                    {
                        "n": "nameQuery",
                        "t": "string",
                        "d": "A filter by user interest name."
                    },
                    {
                        "n": "reachApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    }
                ],
                "write": false
            },
            {
                "id": "googleads.listPlannableUserLists",
                "m": "listPlannableUserLists",
                "d": "Returns the list of plannable user lists with their plannable status.",
                "h": "POST",
                "p": "listPlannableUserLists",
                "params": [],
                "req": "ListPlannableUserListsRequest",
                "res": "ListPlannableUserListsResponse",
                "f": [
                    {
                        "n": "reachApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    },
                    {
                        "n": "customerId",
                        "t": "string",
                        "d": "Required."
                    },
                    {
                        "n": "customerReachGroup",
                        "t": "string",
                        "d": "The name of the customer being planned for."
                    }
                ],
                "write": false
            }
        ]
    },
    {
        "r": "audienceInsights",
        "path": "audienceInsights",
        "label": "Audience Insights",
        "group": "reference",
        "methods": [
            {
                "id": "googleads.audienceInsights.listInsightsEligibleDates",
                "m": "listInsightsEligibleDates",
                "d": "Lists date ranges for which audience insights data can be requested.",
                "h": "POST",
                "p": "audienceInsights:listInsightsEligibleDates",
                "params": [],
                "req": "ListInsightsEligibleDatesRequest",
                "res": "ListInsightsEligibleDatesResponse",
                "f": [
                    {
                        "n": "insightsApplicationInfo",
                        "t": "AdditionalApplicationInfo",
                        "d": "Optional."
                    }
                ],
                "write": false
            }
        ]
    },
    {
        "r": "geoTargetConstants",
        "path": "geoTargetConstants",
        "label": "Geo Target Constants",
        "group": "reference",
        "methods": [
            {
                "id": "googleads.geoTargetConstants.suggest",
                "m": "suggest",
                "d": "Returns GeoTargetConstant suggestions by location name or by resource name.",
                "h": "POST",
                "p": "geoTargetConstants:suggest",
                "params": [],
                "req": "SuggestGeoTargetConstantsRequest",
                "res": "SuggestGeoTargetConstantsResponse",
                "f": [
                    {
                        "n": "locationNames",
                        "t": "GoogleAdsGoogleadsV26Services_SuggestGeoTargetConstantsRequest_LocationNames",
                        "d": "The location names to search by."
                    },
                    {
                        "n": "countryCode",
                        "t": "string",
                        "d": "Returned geo targets are restricted to this country code."
                    },
                    {
                        "n": "locale",
                        "t": "string",
                        "d": "If possible, returned geo targets are translated using this locale."
                    },
                    {
                        "n": "geoTargets",
                        "t": "GoogleAdsGoogleadsV26Services_SuggestGeoTargetConstantsRequest_GeoTargets",
                        "d": "The geo target constant resource names to filter by."
                    }
                ],
                "write": false
            }
        ]
    },
    {
        "r": "googleAdsFields",
        "path": "googleAdsFields",
        "label": "Google Ads Fields (queryable field metadata)",
        "group": "reference",
        "methods": [
            {
                "id": "googleads.googleAdsFields.get",
                "m": "get",
                "d": "Returns just the requested field.",
                "h": "GET",
                "p": "googleAdsFields/{googleAdsFieldsId}",
                "params": [
                    {
                        "n": "resourceName",
                        "full": true
                    }
                ],
                "res": "GoogleAdsField",
                "f": [],
                "write": false
            },
            {
                "id": "googleads.googleAdsFields.search",
                "m": "search",
                "d": "Returns all fields that match the search query.",
                "h": "POST",
                "p": "googleAdsFields:search",
                "params": [],
                "req": "SearchGoogleAdsFieldsRequest",
                "res": "SearchGoogleAdsFieldsResponse",
                "f": [
                    {
                        "n": "pageSize",
                        "t": "integer",
                        "d": "Number of elements to retrieve in a single page."
                    },
                    {
                        "n": "pageToken",
                        "t": "string",
                        "d": "Token of the page to retrieve."
                    },
                    {
                        "n": "query",
                        "t": "string",
                        "d": "Required."
                    }
                ],
                "paged": true,
                "write": false
            }
        ]
    },
    {
        "r": "keywordThemeConstants",
        "path": "keywordThemeConstants",
        "label": "Keyword Theme Constants",
        "group": "reference",
        "methods": [
            {
                "id": "googleads.keywordThemeConstants.suggest",
                "m": "suggest",
                "d": "Returns KeywordThemeConstant suggestions by keyword themes.",
                "h": "POST",
                "p": "keywordThemeConstants:suggest",
                "params": [],
                "req": "SuggestKeywordThemeConstantsRequest",
                "res": "SuggestKeywordThemeConstantsResponse",
                "f": [
                    {
                        "n": "queryText",
                        "t": "string",
                        "d": "The query text of a keyword theme that will be used to map to similar keyword themes."
                    },
                    {
                        "n": "languageCode",
                        "t": "string",
                        "d": "The two letter language code for get corresponding keyword theme for refining the scope of the query, default to 'en' if not set."
                    },
                    {
                        "n": "countryCode",
                        "t": "string",
                        "d": "Upper-case, two-letter country code as defined by ISO-3166."
                    }
                ],
                "write": false
            }
        ]
    },
    {
        "r": "ads",
        "path": "customers.ads",
        "label": "Ads",
        "group": "other",
        "methods": [
            {
                "id": "googleads.customers.ads.mutate",
                "m": "mutate",
                "d": "Updates ads.",
                "h": "POST",
                "p": "customers/{customersId}/ads:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateAdsRequest",
                "res": "MutateAdsResponse",
                "f": [
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "operations",
                        "t": "array<AdOperation>",
                        "d": "Required."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "customizerAttributes",
        "path": "customers.customizerAttributes",
        "label": "Customizer Attributes",
        "group": "other",
        "methods": [
            {
                "id": "googleads.customers.customizerAttributes.mutate",
                "m": "mutate",
                "d": "Creates, updates or removes customizer attributes.",
                "h": "POST",
                "p": "customers/{customersId}/customizerAttributes:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateCustomizerAttributesRequest",
                "res": "MutateCustomizerAttributesResponse",
                "f": [
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<CustomizerAttributeOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "labels",
        "path": "customers.labels",
        "label": "Labels",
        "group": "other",
        "methods": [
            {
                "id": "googleads.customers.labels.mutate",
                "m": "mutate",
                "d": "Creates, updates, or removes labels.",
                "h": "POST",
                "p": "customers/{customersId}/labels:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateLabelsRequest",
                "res": "MutateLabelsResponse",
                "f": [
                    {
                        "n": "operations",
                        "t": "array<LabelOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "reservations",
        "path": "customers.reservations",
        "label": "Reservations",
        "group": "other",
        "methods": [
            {
                "id": "googleads.customers.reservations.bookCampaigns",
                "m": "bookCampaigns",
                "d": "Books the requested campaigns.",
                "h": "POST",
                "p": "customers/{customersId}/reservations:bookCampaigns",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "BookCampaignsRequest",
                "res": "BookCampaignsResponse",
                "f": [
                    {
                        "n": "operation",
                        "t": "BookCampaignsOperation",
                        "d": "The operation to book the campaigns."
                    }
                ],
                "write": true
            },
            {
                "id": "googleads.customers.reservations.quoteCampaigns",
                "m": "quoteCampaigns",
                "d": "Proposes quotes for booking campaigns.",
                "h": "POST",
                "p": "customers/{customersId}/reservations:quoteCampaigns",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "QuoteCampaignsRequest",
                "res": "QuoteCampaignsResponse",
                "f": [
                    {
                        "n": "operation",
                        "t": "QuoteCampaignsOperation",
                        "d": "The operation to quote the campaigns."
                    }
                ],
                "write": false
            }
        ]
    },
    {
        "r": "smartCampaignSettings",
        "path": "customers.smartCampaignSettings",
        "label": "Smart Campaign Settings",
        "group": "other",
        "methods": [
            {
                "id": "googleads.customers.smartCampaignSettings.generatePMaxDraftCampaign",
                "m": "generatePMaxDraftCampaign",
                "d": "Generates a Performance Max (PMax) draft campaign from an existing Smart campaign, initialized with a status of [CampaignStatus.PAUSED] and a creation status of [CampaignCreationStatus.INCOMPLETE].",
                "h": "POST",
                "p": "customers/{customersId}/smartCampaignSettings/{smartCampaignSettingsId}:generatePMaxDraftCampaign",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "smartCampaignSettings"
                    }
                ],
                "req": "GeneratePMaxDraftCampaignRequest",
                "res": "GeneratePMaxDraftCampaignResponse",
                "f": [
                    {
                        "n": "gbpEnabled",
                        "t": "boolean",
                        "d": "Optional."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "Optional."
                    },
                    {
                        "n": "imageEnabled",
                        "t": "boolean",
                        "d": "Optional."
                    }
                ],
                "write": true,
                "validate": true
            },
            {
                "id": "googleads.customers.smartCampaignSettings.getSmartCampaignStatus",
                "m": "getSmartCampaignStatus",
                "d": "Returns the status of the requested Smart campaign.",
                "h": "GET",
                "p": "customers/{customersId}/smartCampaignSettings/{smartCampaignSettingsId}:getSmartCampaignStatus",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "smartCampaignSettings"
                    }
                ],
                "res": "GetSmartCampaignStatusResponse",
                "f": [],
                "write": false
            },
            {
                "id": "googleads.customers.smartCampaignSettings.mutate",
                "m": "mutate",
                "d": "Updates Smart campaign settings for campaigns.",
                "h": "POST",
                "p": "customers/{customersId}/smartCampaignSettings:mutate",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    }
                ],
                "req": "MutateSmartCampaignSettingsRequest",
                "res": "MutateSmartCampaignSettingsResponse",
                "f": [
                    {
                        "n": "partialFailure",
                        "t": "boolean",
                        "d": "If true, successful operations will be carried out and invalid operations will return errors."
                    },
                    {
                        "n": "operations",
                        "t": "array<SmartCampaignSettingOperation>",
                        "d": "Required."
                    },
                    {
                        "n": "validateOnly",
                        "t": "boolean",
                        "d": "If true, the request is validated but not executed."
                    },
                    {
                        "n": "responseContentType",
                        "t": "string",
                        "d": "The response content type setting.",
                        "e": [
                            "UNSPECIFIED",
                            "RESOURCE_NAME_ONLY",
                            "MUTABLE_RESOURCE"
                        ]
                    }
                ],
                "write": true,
                "validate": true
            }
        ]
    },
    {
        "r": "thirdPartyAppAnalyticsLinks",
        "path": "customers.thirdPartyAppAnalyticsLinks",
        "label": "Third-party App Analytics Links",
        "group": "other",
        "methods": [
            {
                "id": "googleads.customers.thirdPartyAppAnalyticsLinks.regenerateShareableLinkId",
                "m": "regenerateShareableLinkId",
                "d": "Regenerate ThirdPartyAppAnalyticsLink.shareable_link_id that should be provided to the third party when setting up app analytics.",
                "h": "POST",
                "p": "customers/{customersId}/thirdPartyAppAnalyticsLinks/{thirdPartyAppAnalyticsLinksId}:regenerateShareableLinkId",
                "params": [
                    {
                        "n": "customerId",
                        "full": false
                    },
                    {
                        "n": "resourceName",
                        "full": true,
                        "c": "thirdPartyAppAnalyticsLinks"
                    }
                ],
                "req": "RegenerateShareableLinkIdRequest",
                "res": "RegenerateShareableLinkIdResponse",
                "f": [],
                "write": true
            }
        ]
    }
];
export const RESOURCES_BY_KEY = new Map(RESOURCES.map((r) => [r.r, r]));
export const METHOD_BY_ID = new Map(RESOURCES.flatMap((resource) => resource.methods.map((method) => [method.id, { resource, method }])));
