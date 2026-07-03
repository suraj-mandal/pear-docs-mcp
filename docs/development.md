# Development and Testing

## Project structure

```text
pear_tool/
├── src/
│   └── index.js            MCP server: loads the snapshot and registers the three tools
├── scripts/
│   ├── fetch-docs.mjs      Build pipeline: snapshots docs.pears.com into data/docs.json
│   └── smoke-test.mjs      Minimal stdio MCP client that exercises all three tools
├── data/
│   └── docs.json           Committed documentation snapshot (generated)
├── docs/                   This Sphinx documentation site
├── package.json            Package metadata, dependencies, and scripts
├── README.md
└── LICENSE.md
```

## Smoke test

A self-contained smoke test performs a full MCP handshake and calls every tool, which is the
quickest way to confirm the server works after a change:

```bash
node scripts/smoke-test.mjs
```

The script spawns the server, sends `initialize` and `tools/list`, then invokes `list_docs`,
`search_docs`, and `get_doc` (including an intentional miss to verify error handling), and
prints a summary of each response.

## npm scripts

```{list-table}
:header-rows: 1
:widths: 30 70

* - Script
  - Description
* - `npm start`
  - Run the MCP server on stdio.
* - `npm run fetch`
  - Build the documentation snapshot into `data/docs.json`.
* - `npm run refresh`
  - Alias for `fetch`; regenerate the snapshot.
```

## Dependencies

- [`@modelcontextprotocol/sdk`](https://www.npmjs.com/package/@modelcontextprotocol/sdk):
  the official MCP server implementation and stdio transport.
- [`zod`](https://www.npmjs.com/package/zod): schema definitions for tool input validation.

## Building this documentation site

The documentation site is built with [Sphinx](https://www.sphinx-doc.org), the
[Furo](https://pradyunsg.me/furo/) theme, [MyST](https://myst-parser.readthedocs.io) for
Markdown, and `sphinxcontrib-mermaid` for diagrams.

```bash
# From the project root
python3 -m venv .venv
source .venv/bin/activate
pip install -r docs/requirements.txt

# Build the HTML site into docs/_build/html
sphinx-build -b html docs docs/_build/html

# Open docs/_build/html/index.html in a browser
```

On Windows, activate the virtual environment with `\.venv\Scripts\activate` instead.

### Hosting

- **Read the Docs** builds automatically from `.readthedocs.yaml` in the project root.
- **GitHub Pages** is published by the workflow in `.github/workflows/docs.yml`, which builds
  the site and deploys it on every push to `main`.
