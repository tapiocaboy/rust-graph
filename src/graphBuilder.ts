import * as vscode from 'vscode';
import {
  GraphNode,
  KnowledgeGraph,
  NodeType,
  SYMBOL_KIND_MAP,
} from './types';

export class GraphBuilder {
  private graph: KnowledgeGraph;
  private nodeIdMap: Map<string, GraphNode> = new Map();
  private processedFiles: Set<string> = new Set();

  constructor() {
    this.graph = {
      nodes: [],
      edges: [],
      metadata: {
        generatedAt: new Date().toISOString(),
        fileCount: 0,
        workspaceName: vscode.workspace.name || 'Unknown',
      },
    };
  }

  async buildFromWorkspace(): Promise<KnowledgeGraph> {
    const config = vscode.workspace.getConfiguration('rustKnowledgeGraph');
    const excludePatterns = config.get<string[]>('excludePatterns', ['**/target/**']);
    
    const excludeGlob = `{${excludePatterns.join(',')}}`;
    const rustFiles = await vscode.workspace.findFiles('**/*.rs', excludeGlob);

    if (rustFiles.length === 0) {
      vscode.window.showWarningMessage('No Rust files found in workspace');
      return this.graph;
    }

    for (const file of rustFiles) {
      await this.processFile(file);
    }

    await this.resolveCallEdges();
    await this.resolveTypeReferences();

    if (this.graph.metadata) {
      this.graph.metadata.fileCount = this.processedFiles.size;
    }

    return this.graph;
  }

  private async processFile(uri: vscode.Uri): Promise<void> {
    if (this.processedFiles.has(uri.fsPath)) {
      return;
    }

    try {
      const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
        'vscode.executeDocumentSymbolProvider',
        uri
      );

      if (!symbols || symbols.length === 0) {
        return;
      }

      const doc = await vscode.workspace.openTextDocument(uri);
      const moduleName = this.extractModuleName(uri.fsPath);

      const moduleNode: GraphNode = {
        id: this.createNodeId(uri.fsPath, moduleName),
        label: moduleName,
        type: 'module',
        file: uri.fsPath,
        line: 0,
      };

      this.addNode(moduleNode);
      this.processSymbols(symbols, uri.fsPath, doc, moduleNode.id);
      this.processedFiles.add(uri.fsPath);
    } catch (error) {
      console.error(`Error processing file ${uri.fsPath}:`, error);
    }
  }

  private processSymbols(
    symbols: vscode.DocumentSymbol[],
    filePath: string,
    doc: vscode.TextDocument,
    parentId: string
  ): void {
    for (const symbol of symbols) {
      const nodeType = this.mapSymbolKind(symbol.kind);
      if (!nodeType) {
        if (symbol.children.length > 0) {
          this.processSymbols(symbol.children, filePath, doc, parentId);
        }
        continue;
      }

      const nodeId = this.createNodeId(filePath, symbol.name, symbol.kind);
      const metadata = this.extractMetadata(symbol, doc);

      const node: GraphNode = {
        id: nodeId,
        label: symbol.name,
        type: nodeType,
        file: filePath,
        line: symbol.range.start.line,
        metadata,
      };

      this.addNode(node);

      this.graph.edges.push({
        source: parentId,
        target: nodeId,
        type: 'contains',
      });

      if (symbol.children.length > 0) {
        this.processChildSymbols(symbol.children, filePath, doc, nodeId, nodeType);
      }
    }
  }

  private processChildSymbols(
    children: vscode.DocumentSymbol[],
    filePath: string,
    doc: vscode.TextDocument,
    parentId: string,
    parentType: NodeType
  ): void {
    for (const child of children) {
      const childNodeType = this.mapSymbolKind(child.kind);
      if (!childNodeType) {
        continue;
      }

      const childId = this.createNodeId(filePath, child.name, child.kind, parentId);
      const metadata = this.extractMetadata(child, doc);

      const childNode: GraphNode = {
        id: childId,
        label: child.name,
        type: childNodeType,
        file: filePath,
        line: child.range.start.line,
        metadata,
      };

      this.addNode(childNode);

      const edgeType = parentType === 'impl' || parentType === 'struct' || parentType === 'enum'
        ? 'owns'
        : 'contains';

      this.graph.edges.push({
        source: parentId,
        target: childId,
        type: edgeType,
      });

      if (child.children.length > 0) {
        this.processChildSymbols(child.children, filePath, doc, childId, childNodeType);
      }
    }
  }

  private async resolveCallEdges(): Promise<void> {
    const functionNodes = this.graph.nodes.filter(n => n.type === 'function');

    for (const node of functionNodes) {
      try {
        const uri = vscode.Uri.file(node.file);
        const doc = await vscode.workspace.openTextDocument(uri);
        const text = doc.getText();
        const lines = text.split('\n');

        const functionLine = lines[node.line];
        if (!functionLine) {
          continue;
        }

        let charPos = 0;
        const fnMatch = functionLine.match(/fn\s+(\w+)/);
        if (fnMatch) {
          charPos = functionLine.indexOf(fnMatch[1]);
        }

        const position = new vscode.Position(node.line, charPos);

        const items = await vscode.commands.executeCommand<vscode.CallHierarchyItem[]>(
          'vscode.prepareCallHierarchy',
          uri,
          position
        );

        if (items && items.length > 0) {
          const outgoingCalls = await vscode.commands.executeCommand<vscode.CallHierarchyOutgoingCall[]>(
            'vscode.provideOutgoingCalls',
            items[0]
          );

          if (outgoingCalls) {
            for (const call of outgoingCalls) {
              const targetId = this.findNodeByLocation(
                call.to.uri.fsPath,
                call.to.name,
                call.to.selectionRange.start.line
              );

              if (targetId) {
                const existingEdge = this.graph.edges.find(
                  e => e.source === node.id && e.target === targetId && e.type === 'calls'
                );

                if (!existingEdge) {
                  this.graph.edges.push({
                    source: node.id,
                    target: targetId,
                    type: 'calls',
                    metadata: {
                      callCount: call.fromRanges.length,
                      lineNumbers: call.fromRanges.map(r => r.start.line),
                    },
                  });
                }
              }
            }
          }
        }
      } catch (error) {
        // Call hierarchy might not be available for all functions
      }
    }
  }

  private async resolveTypeReferences(): Promise<void> {
    const implNodes = this.graph.nodes.filter(n => n.type === 'impl');

    for (const implNode of implNodes) {
      const implName = implNode.label;

      const traitMatch = implName.match(/impl\s+(\w+)\s+for\s+(\w+)/);
      if (traitMatch) {
        const [, traitName, typeName] = traitMatch;

        const traitNode = this.graph.nodes.find(
          n => n.type === 'trait' && n.label === traitName
        );
        const typeNode = this.graph.nodes.find(
          n => (n.type === 'struct' || n.type === 'enum') && n.label === typeName
        );

        if (traitNode && typeNode) {
          this.graph.edges.push({
            source: typeNode.id,
            target: traitNode.id,
            type: 'implements',
          });
        }
      }

      const selfImplMatch = implName.match(/impl\s+(\w+)$/);
      if (selfImplMatch) {
        const [, typeName] = selfImplMatch;
        const typeNode = this.graph.nodes.find(
          n => (n.type === 'struct' || n.type === 'enum') && n.label === typeName
        );

        if (typeNode) {
          this.graph.edges.push({
            source: typeNode.id,
            target: implNode.id,
            type: 'owns',
          });
        }
      }
    }
  }

  private findNodeByLocation(filePath: string, name: string, line: number): string | null {
    const exactMatch = this.graph.nodes.find(
      n => n.file === filePath && n.label === name && n.line === line
    );

    if (exactMatch) {
      return exactMatch.id;
    }

    const nameMatch = this.graph.nodes.find(
      n => n.file === filePath && n.label === name
    );

    return nameMatch?.id || null;
  }

  private addNode(node: GraphNode): void {
    if (!this.nodeIdMap.has(node.id)) {
      this.graph.nodes.push(node);
      this.nodeIdMap.set(node.id, node);
    }
  }

  private createNodeId(
    filePath: string,
    name: string,
    kind?: vscode.SymbolKind,
    parentId?: string
  ): string {
    const base = parentId ? `${parentId}::${name}` : `${filePath}::${name}`;
    return kind !== undefined ? `${base}#${kind}` : base;
  }

  private extractModuleName(filePath: string): string {
    const parts = filePath.split('/');
    const fileName = parts[parts.length - 1];
    return fileName.replace('.rs', '');
  }

  private mapSymbolKind(kind: vscode.SymbolKind): NodeType | null {
    return SYMBOL_KIND_MAP[kind] ?? null;
  }

  private extractMetadata(
    symbol: vscode.DocumentSymbol,
    doc: vscode.TextDocument
  ): GraphNode['metadata'] {
    const lineText = doc.lineAt(symbol.range.start.line).text;
    const metadata: GraphNode['metadata'] = {};

    if (lineText.includes('pub ')) {
      metadata.visibility = 'pub';
    } else if (lineText.includes('pub(crate)')) {
      metadata.visibility = 'pub(crate)';
    } else if (lineText.includes('pub(super)')) {
      metadata.visibility = 'pub(super)';
    }

    if (lineText.includes('async ')) {
      metadata.isAsync = true;
    }

    if (lineText.includes('unsafe ')) {
      metadata.isUnsafe = true;
    }

    const genericMatch = lineText.match(/<([^>]+)>/);
    if (genericMatch) {
      metadata.generics = genericMatch[1];
    }

    return Object.keys(metadata).length > 0 ? metadata : undefined;
  }

  getGraph(): KnowledgeGraph {
    return this.graph;
  }

  clear(): void {
    this.graph = {
      nodes: [],
      edges: [],
      metadata: {
        generatedAt: new Date().toISOString(),
        fileCount: 0,
        workspaceName: vscode.workspace.name || 'Unknown',
      },
    };
    this.nodeIdMap.clear();
    this.processedFiles.clear();
  }
}
