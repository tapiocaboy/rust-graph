import * as assert from 'assert';
import { GraphBuilder } from '../../graphBuilder';

suite('GraphBuilder Test Suite', () => {
  test('GraphBuilder should initialize with empty graph', () => {
    const builder = new GraphBuilder();
    const graph = builder.getGraph();

    assert.ok(graph, 'Graph should be initialized');
    assert.ok(Array.isArray(graph.nodes), 'Nodes should be an array');
    assert.ok(Array.isArray(graph.edges), 'Edges should be an array');
    assert.strictEqual(graph.nodes.length, 0, 'Nodes should be empty initially');
    assert.strictEqual(graph.edges.length, 0, 'Edges should be empty initially');
  });

  test('GraphBuilder should have metadata', () => {
    const builder = new GraphBuilder();
    const graph = builder.getGraph();

    assert.ok(graph.metadata, 'Metadata should exist');
    assert.ok(graph.metadata?.generatedAt, 'generatedAt should exist');
    assert.strictEqual(
      graph.metadata?.fileCount,
      0,
      'fileCount should be 0 initially'
    );
  });

  test('GraphBuilder clear() should reset the graph', () => {
    const builder = new GraphBuilder();
    
    builder.clear();
    const graph = builder.getGraph();

    assert.strictEqual(graph.nodes.length, 0, 'Nodes should be empty after clear');
    assert.strictEqual(graph.edges.length, 0, 'Edges should be empty after clear');
    assert.ok(graph.metadata?.generatedAt, 'Metadata should be reset');
  });

  test('GraphBuilder should handle empty workspace gracefully', async () => {
    const builder = new GraphBuilder();
    
    try {
      const graph = await builder.buildFromWorkspace();
      
      assert.ok(graph, 'Should return a graph even if workspace is empty');
      assert.ok(Array.isArray(graph.nodes), 'Nodes should be an array');
      assert.ok(Array.isArray(graph.edges), 'Edges should be an array');
    } catch (error) {
      assert.fail('Should not throw error for empty workspace');
    }
  });
});
