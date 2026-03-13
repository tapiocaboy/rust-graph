# Changelog

All notable changes to the Rust Knowledge Graph extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-03-13

### Added
- Initial release of Rust Knowledge Graph extension
- Interactive D3.js force-directed graph visualization
- Code analysis using rust-analyzer LSP
- Support for structs, enums, traits, functions, modules, and impl blocks
- Edge types: calls, implements, owns, contains, derives, imports
- Click-to-navigate: jump to source code from graph nodes
- Hover tooltips showing file path, line number, and metadata
- Search functionality to highlight nodes by name
- Filter by node type (show/hide structs, functions, etc.)
- Zoom, pan, and drag interactions
- Auto-refresh on Rust file save (configurable)
- Export graph data as JSON
- Configurable exclude patterns for file filtering
- Status bar integration
- GitHub Actions CI/CD pipeline
- Unit tests for core functionality

### Configuration Options
- `rustKnowledgeGraph.excludePatterns` - Glob patterns to exclude from analysis
- `rustKnowledgeGraph.autoRefresh` - Toggle auto-refresh on file save
- `rustKnowledgeGraph.nodeTypes` - Toggle visibility per node type

[Unreleased]: https://github.com/kalanamith/rust-knowledge-graph/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/kalanamith/rust-knowledge-graph/releases/tag/v0.1.0
