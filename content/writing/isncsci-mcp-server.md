---
title: Building an MCP server for spinal cord injury exams
description: Designing an MCP tool that takes 132 clinical scores: why it accepts ranges, refuses to fill gaps, and leaves the classification to tested code.
published: 2026-12-20
tags: MCP, TypeScript, Tool design
figure: 132
search: Building an MCP server in TypeScript: a clinical example
---

A spinal cord injury exam has 132 scores in it. I wanted an AI assistant to be able to classify one, and I didn't want the model doing the classifying.

The exam is called ISNCSCI. A clinician tests light touch and pin prick at 28 levels on each side of the body, plus ten key muscles on each side. Fixed rules then turn those scores into a level and a grade. I met those rules leading a capstone team that built an assessment tool for Health New Zealand, and they're fiddly. That makes them a bad fit for a language model, which can give you a confident grade with no sign that it skipped a step.

So I built [isncsci-mcp](https://github.com/williamblakedev/isncsci-mcp), a small MCP server with one tool. The model collects the scores, and code works out the answer. It's for education and software testing, not clinical use.

## Don't rewrite the algorithm

The Praxis Spinal Cord Institute already publishes [an open-source implementation](https://github.com/praxis-isncsci/algorithm) on npm. Mine would have been a second version of the same rules, with less testing behind it. The server passes the exam to theirs and returns the result.

What was left was the part between the model and the algorithm: how the scores get in, and what happens when they're wrong.

## Let the model write ranges

The obvious design is one field per score. It's easy to validate, but the model has to write out every level, even when long runs of them are identical.

People don't describe an exam that way. They say "normal down to T4, nothing below". So the tool accepts ranges:

```json
{
  "lightTouch": { "C2-T4": "2", "T5-S4_5": "0" }
}
```

For a T4 injury, the whole request is 304 characters instead of 1,360. It's also easier to check by eye, which matters if a person is approving the call.

## Never fill in a gap

Ranges bring a new risk. If the model writes `C2-T4` and then `T6-S4_5`, T5 has gone missing. The easy fix is a default value, and it's the wrong one. The algorithm would accept it and return a grade that looks as solid as any other.

The server refuses instead, and says what's wrong:

```text
left.pinPrick: no score for T5. Use "NT" if a level was not tested.
```

Overlapping ranges are refused too, since two scores for one level means one of them is wrong. (The exception is the same key written twice: JSON parsing keeps the last one before my code sees it.) The server collects every gap and overlap before it replies, so the model can fix them in one go.

The tool description covers the other half. It tells the model to ask the user about a missing score, and to use `NT` only if they say the level wasn't tested. That part is an instruction, not a guarantee. The server can detect a gap, but it can't detect a made-up score.

## Test it the way a client uses it

Almost all the tests start the built server and talk to it over stdio with the official MCP client. They cover a normal exam, a complete T4 injury, and the same injury with sacral sensation, which moves the grade from A to B. Another checks that ranges and one-score-per-level give identical results.

They don't re-test the classification rules in depth. That's the upstream package's job.

## What I'd reuse

- If fixed rules decide the answer, put them in code and let the model handle the conversation.
- Shape the input around how people describe the problem, then expand it in code.
- Treat missing data as an error, and name the exact field.
- Be clear about which safety rules are enforced and which are only requested.

The code is [on GitHub](https://github.com/williamblakedev/isncsci-mcp).
