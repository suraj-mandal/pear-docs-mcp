# Tools

The server exposes three tools. A typical workflow is to `search_docs` to locate relevant
pages, then `get_doc` to read one in full. Use `list_docs` to browse a section systematically.

(list-docs)=
## `list_docs`

Browse the documentation catalog.

```{list-table}
:header-rows: 1
:widths: 20 15 15 50

* - Parameter
  - Type
  - Required
  - Description
* - `section`
  - enum
  - No
  - Restrict to one section: `overview`, `explanation`, `getting-started`, `how-to`, `reference`.
* - `filter`
  - string
  - No
  - Case-insensitive substring matched against title, path, and description.
```

Returns the matching pages grouped by section, each with its path, title, and description.

(search-docs)=
## `search_docs`

Full-text, relevance-ranked search across every page.

```{list-table}
:header-rows: 1
:widths: 20 15 15 50

* - Parameter
  - Type
  - Required
  - Description
* - `query`
  - string
  - Yes
  - Search terms, for example `hyperswarm topic discovery` or `OTA update`.
* - `section`
  - enum
  - No
  - Restrict results to a single section.
* - `limit`
  - integer
  - No
  - Maximum number of results (1 to 25, default 8).
```

Returns ranked results, each with the page title, path, section, relevance score, and a
snippet showing the matched context.

(get-doc)=
## `get_doc`

Retrieve the full markdown content of a single page.

```{list-table}
:header-rows: 1
:widths: 20 15 15 50

* - Parameter
  - Type
  - Required
  - Description
* - `path`
  - string
  - Yes
  - A page path (`/explanation/workers`), a bare slug (`workers`), or a full docs URL.
```

Path resolution accepts exact paths, bare slugs with a unique suffix match, and full
`docs.pears.com` URLs. When a page cannot be found, the tool suggests close matches.
