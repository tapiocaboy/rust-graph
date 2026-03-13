import * as assert from 'assert';
import * as vscode from 'vscode';
import {
  NodeType,
  EdgeType,
  GraphNode,
  GraphEdge,
  KnowledgeGraph,
  SYMBOL_KIND_MAP,
  NODE_COLORS,
  EDGE_COLORS,
} from '../../types';

suite('Types Test Suite', () => {
  test('NodeType values should be valid', () => {
    const validNodeTypes: NodeType[] = [
      'struct',
      'enum',
      'trait',
      'function',
      'module',
      'impl',
      'const',
      'type',
    ];

    validNodeTypes.forEach((nodeType) => {
      assert.ok(
        typeof nodeType === 'string',
        `${nodeType} should be a string`
      );
    });
  });

  test('EdgeType values should be valid', () => {
    const validEdgeTypes: EdgeType[] = [
      'calls',
      'implements',
      'uses',
      'owns',
      'derives',
      'imports',
      'contains',
    ];

    validEdgeTypes.forEach((edgeType) => {
      assert.ok(
        typeof edgeType === 'string',
        `${edgeType} should be a string`
      );
    });
  });

  test('GraphNode interface should work correctly', () => {
    const node: GraphNode = {
      id: 'test-node-1',
      label: 'TestStruct',
      type: 'struct',
      file: '/path/to/file.rs',
      line: 10,
      metadata: {
        visibility: 'pub',
        isAsync: false,
      },
    };

    assert.strictEqual(node.id, 'test-node-1');
    assert.strictEqual(node.label, 'TestStruct');
    assert.strictEqual(node.type, 'struct');
    assert.strictEqual(node.file, '/path/to/file.rs');
    assert.strictEqual(node.line, 10);
    assert.strictEqual(node.metadata?.visibility, 'pub');
  });

  test('GraphEdge interface should work correctly', () => {
    const edge: GraphEdge = {
      source: 'node-1',
      target: 'node-2',
      type: 'calls',
      weight: 5,
      metadata: {
        callCount: 3,
        lineNumbers: [10, 20, 30],
      },
    };

    assert.strictEqual(edge.source, 'node-1');
    assert.strictEqual(edge.target, 'node-2');
    assert.strictEqual(edge.type, 'calls');
    assert.strictEqual(edge.weight, 5);
    assert.strictEqual(edge.metadata?.callCount, 3);
  });

  test('KnowledgeGraph interface should work correctly', () => {
    const graph: KnowledgeGraph = {
      nodes: [
        {
          id: 'node-1',
          label: 'main',
          type: 'function',
          file: '/src/main.rs',
          line: 1,
        },
        {
          id: 'node-2',
          label: 'helper',
          type: 'function',
          file: '/src/lib.rs',
          line: 10,
        },
      ],
      edges: [
        {
          source: 'node-1',
          target: 'node-2',
          type: 'calls',
        },
      ],
      metadata: {
        generatedAt: new Date().toISOString(),
        fileCount: 2,
        workspaceName: 'test-workspace',
      },
    };

    assert.strictEqual(graph.nodes.length, 2);
    assert.strictEqual(graph.edges.length, 1);
    assert.strictEqual(graph.metadata?.fileCount, 2);
  });

  test('SYMBOL_KIND_MAP should map VS Code symbols correctly', () => {
    assert.strictEqual(SYMBOL_KIND_MAP[vscode.SymbolKind.Struct], 'struct');
    assert.strictEqual(SYMBOL_KIND_MAP[vscode.SymbolKind.Enum], 'enum');
    assert.strictEqual(SYMBOL_KIND_MAP[vscode.SymbolKind.Interface], 'trait');
    assert.strictEqual(SYMBOL_KIND_MAP[vscode.SymbolKind.Function], 'function');
    assert.strictEqual(SYMBOL_KIND_MAP[vscode.SymbolKind.Method], 'function');
    assert.strictEqual(SYMBOL_KIND_MAP[vscode.SymbolKind.Module], 'module');
    assert.strictEqual(SYMBOL_KIND_MAP[vscode.SymbolKind.Class], 'impl');
  });

  test('NODE_COLORS should have colors for all node types', () => {
    const nodeTypes: NodeType[] = [
      'struct',
      'enum',
      'trait',
      'function',
      'module',
      'impl',
      'const',
      'type',
    ];

    nodeTypes.forEach((nodeType) => {
      const color = NODE_COLORS[nodeType];
      assert.ok(color, `Color should be defined for ${nodeType}`);
      assert.ok(color.fill, `Fill color should be defined for ${nodeType}`);
      assert.ok(color.stroke, `Stroke color should be defined for ${nodeType}`);
      assert.ok(
        color.fill.startsWith('#'),
        `Fill color should be a hex value for ${nodeType}`
      );
      assert.ok(
        color.stroke.startsWith('#'),
        `Stroke color should be a hex value for ${nodeType}`
      );
    });
  });

  test('EDGE_COLORS should have colors for all edge types', () => {
    const edgeTypes: EdgeType[] = [
      'calls',
      'implements',
      'uses',
      'owns',
      'derives',
      'imports',
      'contains',
    ];

    edgeTypes.forEach((edgeType) => {
      const color = EDGE_COLORS[edgeType];
      assert.ok(color, `Color should be defined for ${edgeType}`);
      assert.ok(
        color.startsWith('#'),
        `Color should be a hex value for ${edgeType}`
      );
    });
  });
});
