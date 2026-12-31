---
title: Claude's structured outputs can now fail: what to change
description: Claude Opus 5.6 and Sonnet 5.6 can stop with schema_enforcement_failed. What that breaks in parsers, tool loops and batch jobs, and how to handle it.
published: 2026-12-25
tags: LLM APIs, Structured outputs, Python
figure: Failed
search: schema_enforcement_failed: handling it in the Claude API
---

On Claude Opus 5.6 and Sonnet 5.6, the API no longer guarantees that a response matches your schema. Anthropic [calls it a breaking change](https://claude.com/changelog/structured-outputs-v2), and it covers both JSON outputs and strict tool use.

There's a new stop reason to tell you when it happens, `schema_enforcement_failed`, listed in the [21 December release notes](https://platform.claude.com/docs/en/release-notes/overview). The docs describe it as rare and don't give a rate, so I'd plan for it without panicking about it.

Models numbered 5.5 or lower [don't return it](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/earlier-models). That includes Haiku 5.5 and Fable 5.2. If you're staying put, nothing changes today.

## The stop reason is the contract now

The rule in the [troubleshooting guide](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting) is short. Parse JSON output only on `end_turn`. Use a strict tool's input only on `tool_use`. Treat anything else as output that might not match.

That was good practice already, because a refusal or the token limit could leave you with output that doesn't match. It's an easy check to skip, though, if you read "structured outputs" as "always parses".

Here's the shape I'd use for JSON outputs:

```python
import json

def extract(client, request):
    for _ in range(2):
        response = client.messages.create(**request)
        if response.stop_reason == "end_turn":
            texts = [b.text for b in response.content if b.type == "text"]
            return json.loads(texts[-1])
        if response.stop_reason != "schema_enforcement_failed":
            break
    raise RuntimeError(f"No usable output: {response.stop_reason}")
```

It allows one retry, and only for this stop reason. A `max_tokens` stop needs a bigger limit, and a refusal needs its own handling, so sending the same request again isn't the right fix for either.

## Retry once, then look at the schema

The same guide says to throw the response away, keep it out of the conversation history, and send the request again from your own code. The SDK won't retry this one for you. You're billed for the failed response too, which is a decent reason to cap the attempts. If the request uses server tools, they might have run already and can run again on the retry.

If it fails twice, check that the prompt and the schema ask for the same keys and values. If they do, the input might not have a value your schema insists on, or it might be a case the schema can't express. Log it or hand it to a person.

You can head some of that off by keeping fields required but letting them be `null`:

```json
{
  "type": "object",
  "properties": {
    "invoice_number": { "type": "string" },
    "due_date": { "type": ["string", "null"] }
  },
  "required": ["invoice_number", "due_date"],
  "additionalProperties": false
}
```

Now "there's no due date" is a valid answer. The docs recommend this pattern because Claude might otherwise make up a value, which is worse than a failure. A failure at least has a name.

## Places it won't look like a stop reason

This is the part I'd check first, because a tidy `if` statement won't catch all of it. These are all in the troubleshooting guide:

- **Python's `parse()` helper** raises a `pydantic.ValidationError` if the JSON was cut short, and the error doesn't mention the stop reason. If there's no text block, `parsed_output` is `None`.
- **Batches** report the result type as `succeeded`. Counting successes by type will miss these.
- **Amazon Bedrock** returns a 400 error, or ends the stream with an error.
- **The OpenAI SDK compatibility layer** reports `finish_reason` as `length`, same as hitting the token limit. Code that responds by raising the limit may be fixing the wrong thing.

## Tool loops need more care

A bad extraction is annoying. Running half a set of tool calls can be a proper mess.

When a strict call doesn't match, it's left out along with the calls after it, but earlier calls can stay in the response. So you can receive a perfectly valid first call from a response you're meant to discard. Don't run it.

There's a quieter case too. The [strict tool use docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use) say a mismatch can leave you with fewer tool calls than you expect, with no error. If your loop depends on a particular call being there, check for it.

Streaming has its own version. The same page says to run calls only once the stream ends with `message_stop` and the stop reason is `tool_use`. After any other stop, even a closed block isn't safe to run. If your loop fires each tool as its block closes, that's the bit to change.

## You get something back

It isn't all downside. On 5.5 and earlier, [enum values could come back with different capitalisation](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/earlier-models), with no error and a normal stop reason. On the newer models, `enum` and `const` values [match exactly](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/schema-rules).

I'd take that trade. A rare failure with its own stop reason is easier to live with than a quiet mismatch that turns up later as a missing category.

The schema rules are stricter as well. Most keywords that aren't part of JSON Schema, such as OpenAPI's `nullable`, now return a 400 error. If your schemas are generated from somewhere else, check them before you switch.

And a match still only covers what the API enforces. It accepts `minLength` and `maxLength` but ignores them, so length checks belong in your code.

## Before you switch models

1. Search for every place you parse model output, and check the stop reason first.
2. Run tools only on `tool_use`, after the whole response has arrived.
3. Add one retry for `schema_enforcement_failed`, then log it.
4. Count stop reasons in batch results, not just result types.
5. Remove nonstandard keywords from your schemas.
6. Trigger the failure on purpose. The guide has [a small schema that no JSON can satisfy](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/troubleshooting), so you can see what your code does with it. Set `max_tokens` to at least 1,024 for that one. It doesn't cover cut-off JSON or strict tool calls, so fake those in a unit test.
