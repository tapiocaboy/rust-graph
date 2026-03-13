import * as vscode from 'vscode';

export type NodeType = 'struct' | 'enum' | 'trait' | 'function' | 'module' | 'impl' | 'const' | 'type';

export type EdgeType = 'calls' | 'implements' | 'uses' | 'owns' | 'derives' | 'imports' | 'contains';

export interface GraphNode {
  id: string;
  label: string;
  type: NodeType;
  file: string;
  line: number;
  metadata?: {
    visibility?: string;
    generics?: string;
    docComment?: string;
    isAsync?: boolean;
    isUnsafe?: boolean;
  };
}

export interface GraphEdge {
  source: string;
  target: string;
  type: EdgeType;
  weight?: number;
  metadata?: {
    callCount?: number;
    lineNumbers?: number[];
  };
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  metadata?: {
    generatedAt: string;
    fileCount: number;
    workspaceName: string;
  };
}

export interface GraphFilter {
  nodeTypes: Record<NodeType, boolean>;
  edgeTypes: Record<EdgeType, boolean>;
  searchPattern?: string;
  selectedModule?: string;
}

export interface WebviewMessage {
  command: string;
  [key: string]: unknown;
}

export interface NavigateMessage extends WebviewMessage {
  command: 'navigateTo';
  file: string;
  line: number;
}

export interface FilterMessage extends WebviewMessage {
  command: 'filter';
  filter: GraphFilter;
}

export interface SearchMessage extends WebviewMessage {
  command: 'search';
  pattern: string;
}

export interface SymbolMapping {
  kind: vscode.SymbolKind;
  nodeType: NodeType;
}

export const SYMBOL_KIND_MAP: Partial<Record<vscode.SymbolKind, NodeType>> = {
  [vscode.SymbolKind.Struct]: 'struct',
  [vscode.SymbolKind.Enum]: 'enum',
  [vscode.SymbolKind.Interface]: 'trait',
  [vscode.SymbolKind.Function]: 'function',
  [vscode.SymbolKind.Method]: 'function',
  [vscode.SymbolKind.Module]: 'module',
  [vscode.SymbolKind.Class]: 'impl',
  [vscode.SymbolKind.Constant]: 'const',
  [vscode.SymbolKind.TypeParameter]: 'type',
};

export const NODE_COLORS: Record<NodeType, { fill: string; stroke: string }> = {
  struct: { fill: '#4ec9b0', stroke: '#3ab0a0' },
  enum: { fill: '#dcdcaa', stroke: '#c5c48a' },
  trait: { fill: '#c586c0', stroke: '#b374b2' },
  function: { fill: '#569cd6', stroke: '#4a8abf' },
  module: { fill: '#ce9178', stroke: '#b87a5e' },
  impl: { fill: '#9cdcfe', stroke: '#7bc4e8' },
  const: { fill: '#b5cea8', stroke: '#9fb892' },
  type: { fill: '#d7ba7d', stroke: '#c4a86a' },
};

export const EDGE_COLORS: Record<EdgeType, string> = {
  calls: '#569cd6',
  implements: '#c586c0',
  uses: '#9cdcfe',
  owns: '#555555',
  derives: '#dcdcaa',
  imports: '#ce9178',
  contains: '#666666',
};
