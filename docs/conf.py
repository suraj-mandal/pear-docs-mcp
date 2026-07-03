# Configuration file for the Sphinx documentation builder.
# https://www.sphinx-doc.org/en/master/usage/configuration.html

# -- Project information -----------------------------------------------------

project = "Pear Docs MCP Server"
copyright = "2026, Suraj Mandal"
author = "Suraj Mandal"
release = "1.0.0"
version = "1.0.0"

# -- General configuration ---------------------------------------------------

extensions = [
    "myst_parser",            # write documentation in Markdown (MyST)
    "sphinxcontrib.mermaid",  # render Mermaid diagrams
    "sphinx.ext.githubpages", # emit .nojekyll for GitHub Pages hosting
]

# MyST Markdown extensions.
myst_enable_extensions = [
    "colon_fence",  # ::: fenced directives
    "deflist",      # definition lists
    "tasklist",     # GitHub-style task lists
]
myst_heading_anchors = 3  # auto-generate anchors for h1-h3

source_suffix = {
    ".md": "markdown",
    ".rst": "restructuredtext",
}

templates_path = ["_templates"]
exclude_patterns = ["_build", "Thumbs.db", ".DS_Store"]

# -- Options for HTML output -------------------------------------------------

html_theme = "furo"
html_title = "Pear Docs MCP Server"
html_static_path = ["_static"]

html_theme_options = {
    "source_repository": "https://github.com/your-username/pear-docs-mcp/",
    "source_branch": "main",
    "source_directory": "docs/",
    "navigation_with_keys": True,
}

# -- Mermaid configuration ---------------------------------------------------

# Render diagrams in the browser with mermaid.js (no local binary required).
mermaid_version = "10.9.1"
mermaid_init_js = "mermaid.initialize({startOnLoad:true, theme:'default'});"
