# Overview

Pear is Holepunch's peer-to-peer runtime and deployment platform, built on the Bare runtime
and the Hypercore ecosystem (Hyperswarm, HyperDHT, Hyperbee, Hyperdrive, Autobase, and more).
Its documentation spans well over a hundred pages of conceptual explanations, how-to guides,
and API references.

This project packages that documentation as an MCP server. Once registered with a client
such as Claude Code or Claude Desktop, an assistant can call three tools to explore the docs
on demand instead of relying on memorized or outdated information.

## Why this exists

Accuracy
: Answers come from the current, authoritative documentation rather than model recall, which
  reduces hallucinated APIs and outdated guidance.

Speed
: The documentation is bundled locally, so lookups are instant and work offline.

Focus
: An agent can retrieve only the relevant pages instead of loading the entire documentation
  set into its context window.

Reproducibility
: The snapshot is a committed artifact, so every user of the repository queries the exact
  same content until it is deliberately refreshed.

## What you get

- A local MCP server (`src/index.js`) that serves the docs over the stdio transport.
- A build pipeline (`scripts/fetch-docs.mjs`) that snapshots the upstream documentation into
  a single JSON file.
- Three tools: {ref}`list_docs <list-docs>`, {ref}`search_docs <search-docs>`, and
  {ref}`get_doc <get-doc>`.
