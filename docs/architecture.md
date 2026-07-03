# Architecture

The system has two independent halves: an offline **build pipeline** that produces a
documentation snapshot, and a **runtime server** that serves that snapshot over MCP.

```{mermaid}
flowchart TB
    subgraph Build["Build pipeline (run occasionally)"]
        direction TB
        SITE["docs.pears.com"]
        FETCH["scripts/fetch-docs.mjs"]
        SNAP["data/docs.json<br/>(committed snapshot)"]
        SITE -->|sitemap.xml, per-page .md, llms.txt| FETCH
        FETCH -->|normalize and bundle| SNAP
    end

    subgraph Runtime["Runtime server (per session)"]
        direction TB
        SERVER["src/index.js<br/>MCP server"]
        TOOLS["list_docs / search_docs / get_doc"]
        SERVER --> TOOLS
    end

    subgraph Clients["MCP clients"]
        direction TB
        CC["Claude Code"]
        CD["Claude Desktop"]
        OTHER["Any MCP-compatible client"]
    end

    SNAP -->|loaded at startup| SERVER
    CC -->|stdio| SERVER
    CD -->|stdio| SERVER
    OTHER -->|stdio| SERVER
```

## How it works

### Build pipeline

The docs site is unusually friendly to machine consumption, and the fetch script relies on
three of its endpoints:

1. `sitemap.xml` provides the canonical list of every documentation URL.
2. Each page exposes a clean markdown version by appending `.md` to its path
   (for example, `/explanation/workers` is available at `/explanation/workers.md`).
3. `llms.txt` provides a one-line description for each page.

The script merges these sources into a single normalized `data/docs.json` file.

```{mermaid}
sequenceDiagram
    participant S as fetch-docs.mjs
    participant D as docs.pears.com

    S->>D: GET /sitemap.xml
    D-->>S: list of 123 page URLs
    S->>D: GET /llms.txt
    D-->>S: one-line description per page
    loop for each page (6 concurrent)
        S->>D: GET {page}.md
        D-->>S: clean markdown content
    end
    S->>S: normalize paths, attach titles<br/>and descriptions, group by section
    S->>S: write data/docs.json
```

### Runtime server

At startup the server loads `data/docs.json` into memory, builds a path index and a section
list, and registers three tools on an MCP `stdio` transport. From then on it answers tool
calls entirely from memory.

```{mermaid}
sequenceDiagram
    participant C as MCP client
    participant S as Pear Docs MCP server
    participant M as In-memory snapshot

    Note over S,M: On startup, load data/docs.json into memory
    C->>S: initialize
    S-->>C: server info and capabilities
    C->>S: tools/list
    S-->>C: list_docs, search_docs, get_doc

    C->>S: tools/call search_docs { query: "hyperswarm topic" }
    S->>M: score and rank pages
    M-->>S: top matches with snippets
    S-->>C: ranked results and paths

    C->>S: tools/call get_doc { path: "/reference/building-blocks/hyperswarm" }
    S->>M: resolve path
    M-->>S: full page markdown
    S-->>C: page content
```

## Search ranking

`search_docs` uses a lightweight weighted scoring model rather than a full search engine.
Each query term contributes to a page's score based on where it appears:

```{list-table}
:header-rows: 1
:widths: 60 40

* - Match location
  - Weight per term
* - Title
  - 10
* - Path
  - 6
* - Description
  - 4
* - Body
  - 1 per occurrence, capped at 8
* - Exact phrase in title
  - 15 (bonus)
* - Exact phrase in body
  - 5 (bonus)
```

Pages with a score of zero are excluded, and the remainder are returned in descending order
of relevance. This keeps the server dependency-light while still surfacing the most relevant
pages first.
