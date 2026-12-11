# Private AI classification benchmark

Run `node ai-shared.test.js --benchmark` with Node 24. The baseline is the existing v3 page planner and mixed-batch client. v4 prepares common local conversation metadata once, sends each evidence block once, and shares direct-reply and question/answer decisions. Rule-specific checks share the same input where possible. Thresholds and local eligibility remain the same.

| Fixture | Protocol | Median plan (5 runs) | Mock processing | Requests | Wire input | Model checks | Selected / available candidates | Rules with selected evidence |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 240-message synthetic duo | v3 | 78 ms | 537 ms | 56 | 600,505 B | 2,643 | 2,643 / 3,953 | 23 |
| 240-message synthetic duo | v4 | 33 ms | 263 ms | 25 | 259,003 B | 2,283 | 2,643 / 3,953 | 23 |
| 15,101-message generated group | v3 | 234 ms | 359 ms | 39 | 475,075 B | 1,866 | 1,866 / 31,561 | 22 |
| 15,101-message generated group | v4 | 186 ms | 232 ms | 22 | 261,043 B | 1,729 | 1,866 / 31,561 | 22 |

The mock applies a fixed 25 ms per request and produces a valid label for each check. Request count fell 55% and 44%. Wire input fell 57% and 45%, and model checks fell 14% and 7%. These are workload-based cost proxies. Provider invoices depend on model, tokenization, schema and prompt overhead, and caching. A live estimate requires actual input, cached input and output usage multiplied by the configured model's prices. This benchmark made zero provider calls and incurred zero provider charges.

## Token and cost estimate

Run `node ai-shared.test.js --benchmark --estimate` with `js-tiktoken` available. The optional pass captures the real Edge Function's provider request using a mocked provider, encodes instructions, evidence and output schema with `o200k_base`, and encodes a complete synthetic label response. The sample prices are $0.40 per million input tokens and $1.60 per million output tokens. Provider framing, caching, reasoning tokens, actual output label mix and retries can change the invoice.

| Fixture | v3 input / output tokens | v4 input / output tokens | Estimated v3 → v4 cost |
| --- | ---: | ---: | ---: |
| 240-message synthetic duo | 343,345 / 18,669 | 161,674 / 12,773 | $0.1672 → $0.0851 (49% lower) |
| 15,101-message generated group | 265,563 / 14,040 | 147,909 / 9,440 | $0.1287 → $0.0743 (42% lower) |

## Evaluation coverage

The engine defines 36 AI rules. The benchmark preserves the selected coverage of 23 and 22 rules on the two fixtures. The unselected candidates include overlong or incomplete evidence and rule sampling caps. A complete transport response does not measure semantic accuracy. Existing engine fixtures cover all 36 rule aggregators, including incomplete evidence. A private, labeled pilot should measure per-rule agreement, false positives, abstentions, p50/p95 elapsed time and billed tokens before drawing production conclusions.


## Private budget mode (v5)

On the same synthetic fixtures, the one-request budget mode selects only a complete bundle of positive-event candidates with enough local evidence to qualify. Eligible certificate breadth drops sharply. These figures compare the workload and illustrate the tradeoff. The test uses a mocked provider and the same tokenizer and example unit prices as above.

| Fixture | v4 → v5 requests | v4 → v5 selected candidates | v4 → v5 rules with selected evidence | v4 → v5 estimated cost |
| --- | ---: | ---: | ---: | ---: |
| 240-message synthetic duo | 25 → 1 | 2,643 → 10 | 23 → 1 | $0.0851 → $0.0005 |
| 15,101-message generated group | 22 → 1 | 1,866 → 10 | 22 → 1 | $0.0743 → $0.0005 |

Labels in these runs are synthetic. A successful live pilot still needs to measure qualified awards, false positives, incomplete evidence and billed cost. Production profitability also requires measured ad revenue per started analysis.
