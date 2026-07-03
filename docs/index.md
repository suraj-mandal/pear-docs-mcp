# Pear Docs MCP Server

A [Model Context Protocol](https://modelcontextprotocol.io) (MCP) server that exposes the
complete **Pear by Holepunch** documentation ([docs.pears.com](https://docs.pears.com)) to
AI agents and MCP-compatible clients.

It lets an assistant browse, search, and read the Pear documentation directly while helping
you design or build a Pear-based peer-to-peer application. The entire documentation set is
snapshotted into a local JSON file, so the server runs fully offline and answers every
request without a network round trip.

```{list-table}
:header-rows: 0
:widths: 30 70

* - Documentation pages
  - 123
* - Sections
  - overview, explanation, getting-started, how-to, reference
* - Snapshot size
  - approximately 1.2 MB of markdown
* - Transport
  - stdio (standard input/output)
* - Runtime
  - Node.js 18 or newer
* - Network at runtime
  - None; content is served from a local snapshot
```

## Get started

```{toctree}
:maxdepth: 2
:caption: Documentation

overview
architecture
tools
installation
usage
development
reference
attribution
```

## Quick links

- {doc}`installation` — install dependencies and generate the snapshot.
- {doc}`tools` — the three tools the server exposes.
- {doc}`architecture` — how the build pipeline and runtime server fit together.
- {doc}`usage` — example tool calls.
