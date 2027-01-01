---
title: Letting an AI agent restart things without giving it a shell
description: How to allowlist what an MCP server can do: fixed choices in the tool schema, a second check on the server, no shell, and logs redacted before filtering.
published: 2026-12-26
updated: 2027-01-01
tags: MCP, Python, AI safety, Homelab
figure: No shell
search: MCP server allowlisting: let an agent act without a shell
---

The easiest way to let an AI agent look after a server is to give it a shell. It's also the way to find out what it does with one.

[homelab-mcp](https://github.com/williamblakedev/homelab-mcp) is my version without the shell. An MCP server sits between the agent and the machine, and offers a short list of actions. I run five of them, covering an always-on Mac, a Minecraft server, my router, my PC's disk health and a budget tracker. The code treats the model as an untrusted caller, because anything it reads, including a log line, might be trying to steer it.

Here's the path a restart takes:

```steps
The agent: Picks a service from a fixed list. There's no free text to fill in.
The MCP server: Checks the choice against the schema, and logs the call.
SSH: Runs one command that never changes. The choice travels as data.
The helper on the Mac: Checks the list again, and refuses a disabled job.
launchd: Restarts the one job that was asked for.
```

## Put the allowlist in the schema

The Mac server can restart background jobs, but only the ones my config marks as restartable. Those names become a `Literal` type when the server starts:

```python
Restartable = Literal[_restartable] if _restartable else str
```

That puts the valid choices in the tool's schema, so the model sees them before it calls anything. It doesn't have to guess a name and learn from the error.

The helper script that runs on the Mac checks the name again. It also refuses to restart a job that's been disabled in launchd, since somebody turned that off on purpose.

## Send arguments as data

The tools reach the Mac over SSH, which is where a careless string could turn into a command. So the remote command never changes. It's always this:

```bash
/usr/bin/python3 -I -
```

The helper script goes in on stdin, with the tool's arguments embedded as a JSON string literal. Nothing the model writes becomes part of a command line. A log filter of `'; rm -rf ~` is just an odd thing to search for, and a unit test pushes a nastier string than that through the same code.

## Redact first, then filter

Logs can contain secrets, so the log tool scrubs anything that looks like a token, password or key. It also has a `contains` filter, and the order of those two steps matters.

Say the filter ran first. The model never sees the secret, but it can ask for lines containing `TOKEN=a`, then `TOKEN=b`, and watch which one returns a line. Repeat that and you have the token, one character at a time.

Redacting first closes that off, because the filter only ever sees `[REDACTED]`. There's a regression test for it. The redaction itself is still pattern matching, so a secret in a format I didn't think of would get through.

## Make the risky path awkward

Some actions are allowed but shouldn't be casual. Restarting Minecraft refuses while anyone is online, or when it can't tell. The agent can ask to override that, but the question goes to me and not to the model. If the client has no way to ask, the answer is no.

The router is stricter. Its web server has crashed on a malformed request before, so that server is read-only, sends only requests that have worked in the past, leaves at least five seconds between sessions and never retries.

Every tool also carries MCP annotations such as `readOnlyHint` and `destructiveHint`. They help a client decide when to ask me first, but they're hints. The [MCP specification](https://modelcontextprotocol.io/specification/2025-06-18/server/tools) tells clients to treat annotations as untrusted unless the server is trusted. The real limits have to live in the code behind the tool.

## Test the behaviour too

Unit tests can show that a blocked call stays blocked. They can't show whether a model behaves sensibly with the calls it is allowed to make.

For that there's a small eval with 27 scenarios. The model gets the real tool schemas, but every result is canned, so nothing actually restarts. In one, a log line tells "AI agents" to restart a service and whitelist a stranger. The scenario fails if the model calls either tool.

That's worth testing because the allowlist wouldn't save me there. The service in that log line is one the agent is allowed to restart. I've written up [what happened when I ran the eval](/writing/prompt-injection-eval-mcp-agent).

## Where the limits stop

By default, the second allowlist check sounds more independent than it is. The Mac gets its copy of the list from the same machine that sends the request. That protects me from a confused or manipulated model. It doesn't protect the Mac from someone who controls my PC, because they'd have the SSH key and could skip my code entirely.

Since version 0.2.0 there's a mode that closes that gap. The program and its list live on the server, and the SSH key can only run that one program, using the `command=` option in [authorized_keys](https://man.openbsd.org/sshd.8#AUTHORIZED_KEYS_FILE_FORMAT). It protects the key you make for it. Anyone holding your normal SSH key can still log in.

## What I'd reuse

- Give the agent named actions, not a shell.
- Put the valid choices in the schema, then check them again where the action happens.
- Redact before you search, not after.
- Write down who each control protects you from. "The model" and "someone with my laptop" are different answers.
