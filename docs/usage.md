# Usage

Once registered, an assistant can call the tools naturally. The following examples show the
tool name and arguments alongside a description of the result.

Browse the reference section for Hypercore-related modules:

```text
list_docs { "section": "reference", "filter": "hyper" }
```

Search for guidance on connecting peers:

```text
search_docs { "query": "connect two peers by public key hole punching", "limit": 3 }
```

Read a specific page in full using a bare slug:

```text
get_doc { "path": "workers" }
```

Read a page using its full path:

```text
get_doc { "path": "/reference/building-blocks/hyperswarm" }
```

## Updating the documentation snapshot

The upstream documentation changes over time. To refresh the local snapshot:

```bash
npm run refresh
```

This re-runs the fetch pipeline and overwrites `data/docs.json` with the latest content.
Commit the updated file to publish the new snapshot to anyone using the repository. The
snapshot records a `generatedAt` timestamp so you can tell when it was last updated.
