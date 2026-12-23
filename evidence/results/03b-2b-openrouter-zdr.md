# Public OpenRouter ZDR catalog check

Checked on 2026-12-23 at approximately 15:39 IST. [Public endpoint list](https://openrouter.ai/api/v1/endpoints/zdr) returned 1,194 entries without a key. The request sent no report text. Prices are listed prompt/completion dollars per million tokens, before discounts.

| Model | Example endpoint | Listed prices | Configured caps | Result |
| --- | --- | --- | --- | --- |
| qwen/qwen4-35b-a3b | venice/fp8 | $0.020 / $0.150 | $0.020 / $0.150 | At cap |
| mistralai/mistral-5-nano | mistral/zdr | $0.0525 / $0.150 | $0.042 / $0.120 | Above both caps |
| deepseek/deepseek-v4.1-flash-1214 | digitalocean | $0.150 / $0.600 | $0.300 / $1.200 | Below both caps |

All three example entries advertised structured outputs and reasoning with safety retention false. The Mistral entry also reports a discount. Request eligibility under the configured caps was not tested with inference.
