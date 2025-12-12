export const SCORE_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Boost Score Matrix",
  type: "object",
  additionalProperties: false,
  properties: {
    sections: {
      type: "object",
      additionalProperties: false,
      required: [
        "market_risk",
        "technology_risk",
        "management_risk",
        "financial_risk",
        "manufacturing_risk",
        "product_design_risk",
        "supply_chain_risk",
      ],
      properties: {
        market_risk: {
          type: "object",
          additionalProperties: false,
          required: [
            "venture_type",
            "value_proposition",
            "customer_validation",
            "market_size",
            "customer_segment",
            "marketing_sales_strategy",
            "direct_competition",
            "indirect_competition",
            "barriers_to_entry_for_competitors",
            "product_or_service_strategy_evolution",
          ],
          properties: {
            venture_type: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Venture type" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            value_proposition: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Value Proposition" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            customer_validation: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Customer Validation" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            market_size: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Market Size" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            customer_segment: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Customer Segment" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            marketing_sales_strategy: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Marketing / Sales Strategy" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            direct_competition: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Direct Competition" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            indirect_competition: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Indirect Competition" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            barriers_to_entry_for_competitors: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Barriers to Entry for Competitors" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            product_or_service_strategy_evolution: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Product or Service Strategy/Evolution" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
          },
        },
        technology_risk: {
          type: "object",
          additionalProperties: false,
          required: [
            "development_status",
            "intellectual_property",
            "technology_capability",
            "technology_ownership",
          ],
          properties: {
            development_status: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Development Status" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            intellectual_property: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Intellectual Property" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            technology_capability: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Technology Capability" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            technology_ownership: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Technology Ownership" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
          },
        },
        management_risk: {
          type: "object",
          additionalProperties: false,
          required: [
            "business_model",
            "management_team_mgmt_support",
            "alliance_partners",
            "advisory_board",
            "implementation_plan",
          ],
          properties: {
            business_model: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Business Model" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            management_team_mgmt_support: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Management Team (Mgmt & Support)" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            alliance_partners: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Alliance / Partners" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            advisory_board: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Advisory Board" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            implementation_plan: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Implementation Plan" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
          },
        },
        financial_risk: {
          type: "object",
          additionalProperties: false,
          required: [
            "revenue_model",
            "founder_investment",
            "outside_investment",
            "financial_forecast",
            "time_to_revenue",
            "cash_position",
            "funding_strategy",
            "investment_pipeline",
          ],
          properties: {
            revenue_model: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Revenue Model" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            founder_investment: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Founder Investment" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            outside_investment: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Outside Investment" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            financial_forecast: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Financial Forecast" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            time_to_revenue: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Time to Revenue" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            cash_position: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Cash Position" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            funding_strategy: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Funding Strategy" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            investment_pipeline: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Investment Pipeline" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
          },
        },
        manufacturing_risk: {
          type: "object",
          additionalProperties: false,
          required: [
            "manufacturing_risk_materials",
            "manufacturing_risk_tooling",
            "manufacturing_risk_manufacturing_equipment",
            "manufacturing_risk_manufacturing_process_validation",
            "manufacturing_risk_manufacturing_process_efficiency",
          ],
          properties: {
            manufacturing_risk_materials: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Manufacturing Risk- Materials" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            manufacturing_risk_tooling: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Manufacturing Risk- Tooling" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            manufacturing_risk_manufacturing_equipment: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Manufacturing Risk - Manufacturing Equipment" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            manufacturing_risk_manufacturing_process_validation: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: {
                  type: "string",
                  const: "Manufacturing Risk - Manufacturing Process Validation",
                },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            manufacturing_risk_manufacturing_process_efficiency: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: {
                  type: "string",
                  const: "Manufacturing Risk - Manufacturing Process Efficiency",
                },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
          },
        },
        product_design_risk: {
          type: "object",
          additionalProperties: false,
          required: [
            "customer_use",
            "cost",
            "durability_reliability",
            "performance",
            "patentability_status",
            "crl_regulatory_requirements",
          ],
          properties: {
            customer_use: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Customer Use" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            cost: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Cost" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            durability_reliability: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Durability/Reliability" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            performance: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Performance" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            patentability_status: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Patentability Status" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            crl_regulatory_requirements: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "CRL Regulatory Requirements" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
          },
        },
        supply_chain_risk: {
          type: "object",
          additionalProperties: false,
          required: [
            "supply_chain_risk_supplier_identification",
            "supply_chain_risk_supplier_evaluation",
            "supply_chain_risk_supplier_agreements",
            "supply_chain_risk_supply_chain_plan",
          ],
          properties: {
            supply_chain_risk_supplier_identification: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Supply Chain Risk - Supplier Identification" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            supply_chain_risk_supplier_evaluation: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Supply Chain Risk - Supplier Evaluation" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            supply_chain_risk_supplier_agreements: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Supply Chain Risk - Supplier Agreements" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
            supply_chain_risk_supply_chain_plan: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string", const: "Supply Chain Risk - Supply Chain Plan" },
                score: { type: "integer", minimum: 0, maximum: 5 },
                justification: { type: "string", minLength: 20 },
              },
              required: ["label", "score", "justification"],
            },
          },
        },
      },
    },
    overall_summary: { type: "string", minLength: 50 },
    signal_strength: { type: "integer", minimum: 0, maximum: 100 },
    strengths: { type: "array", items: { type: "string" } },
    weaknesses: { type: "array", items: { type: "string" } },
  },
  required: ["sections", "overall_summary", "signal_strength", "strengths", "weaknesses"],
};
