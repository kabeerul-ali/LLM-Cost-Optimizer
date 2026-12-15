# Model tiers and selection policy

Last reviewed: 15 December 2026.

The optimizer uses three quality labels: `economy`, `balanced`, and `frontier`. These are product heuristics, not provider-certified quality rankings or benchmark results.

## Current executable catalogue

| Provider | Model | Tier | API lifecycle |
|---|---|---|---|
| OpenAI | GPT-4o mini | Balanced | Deprecated |
| OpenAI | GPT-4o | Frontier | Deprecated |

The current assignment sample starts with GPT-4o and allows a balanced requirement to consider GPT-4o mini. The engine chooses the least expensive model within the same provider that meets the selected minimum tier. It never compares models across providers.

## Important limitations

- Tier assignments are provisional heuristics. They must be supported by task-specific evaluation before production recommendations.
- A deprecated model should not be selected for a new production integration. It is retained here to keep the existing sample workload reproducible.
- Provider catalogue availability is separate from provider brand presence in the marketing strip.
- Models with different modalities, context-length pricing bands, regional rates, cache-write fees, or special processing tiers need explicit pricing dimensions before being enabled.
- No model is guaranteed to meet a workload's quality requirement based on its tier label alone. Run representative evaluations.
