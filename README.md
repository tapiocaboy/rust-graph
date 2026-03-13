# Rust Knowledge Graph

> Visualize your Rust codebase as an interactive knowledge graph. Understand complex relationships between structs, traits, functions, and modules at a glance.

[![Build](https://github.com/kalanamith/rust-knowledge-graph/actions/workflows/build.yml/badge.svg)](https://github.com/kalanamith/rust-knowledge-graph/actions/workflows/build.yml)
[![VS Code Marketplace](https://img.shields.io/visual-studio-marketplace/v/kalanamith.rust-knowledge-graph)](https://marketplace.visualstudio.com/items?itemName=kalanamith.rust-knowledge-graph)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## Why This Extension?

Working on large Rust codebases can be overwhelming. You've got traits implementing other traits, structs with complex lifetimes, and functions calling functions across dozens of modules. Traditional code navigation helps, but sometimes you need to see the big picture.

This extension generates an interactive graph visualization of your Rust code, showing you:
- How your types relate to each other
- Which functions call which
- Where your traits are implemented
- How modules are organized

It's like having a living architecture diagram that stays in sync with your code.

## Features

### Code Analysis
- Leverages **rust-analyzer** LSP for accurate semantic analysis
- Extracts structs, enums, traits, functions, modules, and impl blocks
- Resolves call hierarchies and trait implementations
- Handles workspaces with multiple crates

### Interactive Visualization
- **Force-directed graph** powered by D3.js
- **Zoom & pan** to navigate large graphs
- **Drag nodes** to reorganize the layout
- **Click to navigate** directly to source code
- **Hover tooltips** showing file path, line number, and metadata
- **Search** to highlight nodes by name
- **Filter** by node type (show only structs, hide functions, etc.)

### Customization
- Configurable exclude patterns (skip `target/`, `tests/`, etc.)
- Auto-refresh on file save (optional)
- Export graph data as JSON for external tools

## Quick Start

### Prerequisites

- VS Code 1.85.0 or later (also works with Cursor)
- [rust-analyzer](https://rust-analyzer.github.io/) extension installed
- A Rust project with `Cargo.toml`

### Installation

**Option 1: VS Code Marketplace**

Search for "Rust Knowledge Graph" in the Extensions view, or:

```bash
code --install-extension kalanamith.rust-knowledge-graph
```

**Option 2: Build from Source**

```bash
git clone https://github.com/kalanamith/rust-knowledge-graph.git
cd rust-knowledge-graph
npm install
npm run package
code --install-extension rust-knowledge-graph-*.vsix
```

### Usage

1. Open a Rust project
2. Wait for rust-analyzer to index (check the status bar)
3. Press `Cmd+Shift+P` (macOS) or `Ctrl+Shift+P` (Windows/Linux)
4. Type **"Show Rust Knowledge Graph"** and press Enter

The graph will open in a side panel. Click any node to jump to its definition.

## Commands

| Command | Description |
|---------|-------------|
| `Show Rust Knowledge Graph` | Generate and display the knowledge graph |
| `Refresh Rust Knowledge Graph` | Rebuild the graph with latest changes |

## Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `rustKnowledgeGraph.excludePatterns` | `["**/target/**"]` | Glob patterns to exclude from analysis |
| `rustKnowledgeGraph.autoRefresh` | `true` | Rebuild graph automatically on file save |
| `rustKnowledgeGraph.nodeTypes` | All enabled | Toggle visibility per node type |

Example `settings.json`:

```json
{
  "rustKnowledgeGraph.excludePatterns": [
    "**/target/**",
    "**/tests/**",
    "**/benches/**"
  ],
  "rustKnowledgeGraph.autoRefresh": false
}
```

## Graph Legend

### Node Types

| Type | Color | Description |
|------|-------|-------------|
| Struct | Teal | Data structures |
| Enum | Yellow | Enumerations |
| Trait | Purple | Trait definitions |
| Function | Blue | Functions and methods |
| Module | Orange | Module declarations |
| Impl | Light Blue | Implementation blocks |

### Edge Types

| Type | Description |
|------|-------------|
| `calls` | Function invocations |
| `implements` | Trait implementations |
| `owns` | Struct fields, impl methods |
| `contains` | Module hierarchy |
| `derives` | Derive macro usage |
| `imports` | Use statements |

## Performance Notes

- Works well with codebases up to ~1000 symbols
- Larger projects may take a few seconds to analyze
- Use exclude patterns to skip generated code or vendored dependencies
- The graph uses WebGL acceleration when available

## Development

### Building Locally

```bash
# Install dependencies
npm install

# Compile TypeScript (one-time)
npm run compile

# Watch mode (recompile on change)
npm run watch

# Run linter
npm run lint

# Package as .vsix
npm run package

# Run the full build script
./build.sh
```

### Project Structure

```
rust-knowledge-graph/
├── src/
│   ├── extension.ts      # Extension entry point
│   ├── graphBuilder.ts   # Code analysis and graph construction
│   ├── graphPanel.ts     # Webview panel with D3.js visualization
│   └── types.ts          # TypeScript interfaces
├── media/                # Static assets
├── .github/workflows/    # CI/CD pipelines
└── package.json
```

### Running Tests

```bash
npm run pretest
npm test
```

## Contributing

Contributions are welcome! Here's how to get started:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run `npm run lint` and fix any issues
5. Commit (`git commit -m 'Add amazing feature'`)
6. Push (`git push origin feature/amazing-feature`)
7. Open a Pull Request

Please ensure your PR:
- Passes all CI checks
- Includes relevant tests (if applicable)
- Updates documentation as needed

## Roadmap

- [ ] Clustering by module with expandable groups
- [ ] Diff mode: highlight changes between commits
- [ ] Cargo.toml dependency graph integration
- [ ] Export to Mermaid/GraphViz format
- [ ] Minimap for large graphs
- [ ] Custom color themes

## Known Limitations

- Requires rust-analyzer to be running and indexed
- Some edge types (like macro expansions) aren't fully supported yet
- Very large graphs (>2000 nodes) may be slow to render

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

Built with:
- [rust-analyzer](https://rust-analyzer.github.io/) - The excellent Rust language server
- [D3.js](https://d3js.org/) - Powerful visualization library
- [VS Code Extension API](https://code.visualstudio.com/api)

---

**Found a bug?** [Open an issue](https://github.com/kalanamith/rust-knowledge-graph/issues)

**Have an idea?** [Start a discussion](https://github.com/kalanamith/rust-knowledge-graph/discussions)
