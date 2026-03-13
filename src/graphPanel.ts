import * as vscode from 'vscode';
import {
  KnowledgeGraph,
  WebviewMessage,
  NODE_COLORS,
  EDGE_COLORS,
} from './types';

export class GraphPanel {
  public static currentPanel: GraphPanel | undefined;
  private readonly panel: vscode.WebviewPanel;
  private readonly extensionUri: vscode.Uri;
  private currentGraph: KnowledgeGraph;
  private disposables: vscode.Disposable[] = [];

  public static createOrShow(
    context: vscode.ExtensionContext,
    graph: KnowledgeGraph
  ): GraphPanel {
    const column = vscode.ViewColumn.Beside;

    if (GraphPanel.currentPanel) {
      GraphPanel.currentPanel.panel.reveal(column);
      GraphPanel.currentPanel.update(graph);
      return GraphPanel.currentPanel;
    }

    const panel = vscode.window.createWebviewPanel(
      'rustKnowledgeGraph',
      'Rust Knowledge Graph',
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(context.extensionUri, 'media'),
        ],
      }
    );

    GraphPanel.currentPanel = new GraphPanel(panel, context.extensionUri, graph);
    return GraphPanel.currentPanel;
  }

  private constructor(
    panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    graph: KnowledgeGraph
  ) {
    this.panel = panel;
    this.extensionUri = extensionUri;
    this.currentGraph = graph;

    this.update(graph);

    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);

    this.panel.webview.onDidReceiveMessage(
      (message: WebviewMessage) => this.handleMessage(message),
      null,
      this.disposables
    );
  }

  public update(graph: KnowledgeGraph): void {
    this.currentGraph = graph;
    this.panel.webview.html = this.getHtmlContent(graph);
  }

  private handleMessage(message: WebviewMessage): void {
    switch (message.command) {
      case 'navigateTo':
        this.navigateToFile(message.file as string, message.line as number);
        break;
      case 'ready':
        this.panel.webview.postMessage({
          command: 'graphData',
          graph: this.currentGraph,
        });
        break;
      case 'exportGraph':
        this.exportGraph(message.format as string);
        break;
      default:
        console.log('Unknown message:', message);
    }
  }

  private async navigateToFile(filePath: string, line: number): Promise<void> {
    try {
      const uri = vscode.Uri.file(filePath);
      const doc = await vscode.workspace.openTextDocument(uri);
      const editor = await vscode.window.showTextDocument(doc, {
        viewColumn: vscode.ViewColumn.One,
        selection: new vscode.Range(line, 0, line, 0),
      });
      
      editor.revealRange(
        new vscode.Range(line, 0, line, 0),
        vscode.TextEditorRevealType.InCenter
      );
    } catch (error) {
      vscode.window.showErrorMessage(`Could not open file: ${filePath}`);
    }
  }

  private async exportGraph(format: string): Promise<void> {
    const content = format === 'json'
      ? JSON.stringify(this.currentGraph, null, 2)
      : this.convertToGraphviz(this.currentGraph);

    const doc = await vscode.workspace.openTextDocument({
      content,
      language: format === 'json' ? 'json' : 'plaintext',
    });

    await vscode.window.showTextDocument(doc);
  }

  private convertToGraphviz(graph: KnowledgeGraph): string {
    let dot = 'digraph RustKnowledgeGraph {\n';
    dot += '  rankdir=LR;\n';
    dot += '  node [shape=box, style=filled];\n\n';

    for (const node of graph.nodes) {
      const color = NODE_COLORS[node.type]?.fill || '#666666';
      dot += `  "${node.id}" [label="${node.label}", fillcolor="${color}"];\n`;
    }

    dot += '\n';

    for (const edge of graph.edges) {
      const color = EDGE_COLORS[edge.type] || '#555555';
      dot += `  "${edge.source}" -> "${edge.target}" [color="${color}", label="${edge.type}"];\n`;
    }

    dot += '}\n';
    return dot;
  }

  private dispose(): void {
    GraphPanel.currentPanel = undefined;

    this.panel.dispose();

    while (this.disposables.length) {
      const disposable = this.disposables.pop();
      if (disposable) {
        disposable.dispose();
      }
    }
  }

  private getHtmlContent(graph: KnowledgeGraph): string {
    const nonce = this.getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}' https://d3js.org;">
  <title>Rust Knowledge Graph</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: var(--vscode-font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
      background: var(--vscode-editor-background, #1e1e1e);
      color: var(--vscode-editor-foreground, #d4d4d4);
      overflow: hidden;
      height: 100vh;
      width: 100vw;
    }

    .toolbar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 48px;
      background: var(--vscode-sideBar-background, #252526);
      border-bottom: 1px solid var(--vscode-sideBar-border, #454545);
      display: flex;
      align-items: center;
      padding: 0 12px;
      gap: 12px;
      z-index: 1000;
    }

    .toolbar-group {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .toolbar-divider {
      width: 1px;
      height: 24px;
      background: var(--vscode-sideBar-border, #454545);
    }

    .search-input {
      background: var(--vscode-input-background, #3c3c3c);
      border: 1px solid var(--vscode-input-border, #3c3c3c);
      color: var(--vscode-input-foreground, #cccccc);
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 13px;
      width: 200px;
    }

    .search-input:focus {
      outline: 1px solid var(--vscode-focusBorder, #007fd4);
      border-color: var(--vscode-focusBorder, #007fd4);
    }

    .btn {
      background: var(--vscode-button-background, #0e639c);
      color: var(--vscode-button-foreground, #ffffff);
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .btn:hover {
      background: var(--vscode-button-hoverBackground, #1177bb);
    }

    .btn-secondary {
      background: var(--vscode-button-secondaryBackground, #3a3d41);
      color: var(--vscode-button-secondaryForeground, #ffffff);
    }

    .btn-secondary:hover {
      background: var(--vscode-button-secondaryHoverBackground, #45494e);
    }

    .filter-checkbox {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      cursor: pointer;
    }

    .filter-checkbox input {
      cursor: pointer;
    }

    .node-badge {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 2px;
      margin-right: 4px;
    }

    .stats {
      margin-left: auto;
      font-size: 12px;
      color: var(--vscode-descriptionForeground, #858585);
    }

    svg {
      position: fixed;
      top: 48px;
      left: 0;
      width: 100vw;
      height: calc(100vh - 48px);
    }

    .node circle {
      stroke-width: 2px;
      cursor: pointer;
      transition: transform 0.1s;
    }

    .node:hover circle {
      transform: scale(1.2);
    }

    .node text {
      fill: var(--vscode-editor-foreground, #d4d4d4);
      font-size: 11px;
      pointer-events: none;
      text-shadow: 0 1px 2px rgba(0,0,0,0.5);
    }

    .node.selected circle {
      stroke-width: 4px;
      stroke: #fff !important;
    }

    .node.highlighted circle {
      filter: brightness(1.3);
    }

    .node.dimmed {
      opacity: 0.3;
    }

    .link {
      stroke-opacity: 0.6;
      fill: none;
    }

    .link.highlighted {
      stroke-opacity: 1;
      stroke-width: 3px !important;
    }

    .link.dimmed {
      stroke-opacity: 0.1;
    }

    .tooltip {
      position: fixed;
      padding: 8px 12px;
      background: var(--vscode-editorHoverWidget-background, #252526);
      border: 1px solid var(--vscode-editorHoverWidget-border, #454545);
      border-radius: 4px;
      color: var(--vscode-editorHoverWidget-foreground, #cccccc);
      font-size: 12px;
      pointer-events: none;
      opacity: 0;
      z-index: 2000;
      max-width: 300px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    }

    .tooltip-title {
      font-weight: bold;
      margin-bottom: 4px;
      color: var(--vscode-editor-foreground, #d4d4d4);
    }

    .tooltip-type {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 3px;
      font-size: 10px;
      margin-bottom: 4px;
    }

    .tooltip-file {
      font-size: 11px;
      color: var(--vscode-descriptionForeground, #858585);
      word-break: break-all;
    }

    .legend {
      position: fixed;
      bottom: 12px;
      right: 12px;
      background: var(--vscode-sideBar-background, #252526);
      border: 1px solid var(--vscode-sideBar-border, #454545);
      border-radius: 6px;
      padding: 12px;
      font-size: 11px;
      z-index: 1000;
    }

    .legend-title {
      font-weight: bold;
      margin-bottom: 8px;
      color: var(--vscode-editor-foreground, #d4d4d4);
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 4px;
    }

    .legend-color {
      width: 12px;
      height: 12px;
      border-radius: 50%;
    }

    .minimap {
      position: fixed;
      bottom: 12px;
      left: 12px;
      width: 150px;
      height: 100px;
      background: var(--vscode-sideBar-background, #252526);
      border: 1px solid var(--vscode-sideBar-border, #454545);
      border-radius: 6px;
      overflow: hidden;
      z-index: 1000;
    }

    .minimap-viewport {
      stroke: var(--vscode-focusBorder, #007fd4);
      stroke-width: 1;
      fill: rgba(0, 127, 212, 0.1);
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-group">
      <input type="text" class="search-input" id="searchInput" placeholder="Search nodes...">
    </div>
    
    <div class="toolbar-divider"></div>
    
    <div class="toolbar-group">
      <label class="filter-checkbox">
        <input type="checkbox" id="filterStruct" checked>
        <span class="node-badge" style="background: #4ec9b0;"></span>
        Struct
      </label>
      <label class="filter-checkbox">
        <input type="checkbox" id="filterEnum" checked>
        <span class="node-badge" style="background: #dcdcaa;"></span>
        Enum
      </label>
      <label class="filter-checkbox">
        <input type="checkbox" id="filterTrait" checked>
        <span class="node-badge" style="background: #c586c0;"></span>
        Trait
      </label>
      <label class="filter-checkbox">
        <input type="checkbox" id="filterFunction" checked>
        <span class="node-badge" style="background: #569cd6;"></span>
        Function
      </label>
      <label class="filter-checkbox">
        <input type="checkbox" id="filterModule" checked>
        <span class="node-badge" style="background: #ce9178;"></span>
        Module
      </label>
    </div>
    
    <div class="toolbar-divider"></div>
    
    <div class="toolbar-group">
      <button class="btn btn-secondary" id="resetZoom">Reset Zoom</button>
      <button class="btn btn-secondary" id="exportJson">Export JSON</button>
    </div>
    
    <div class="stats">
      <span id="nodeCount">0</span> nodes, <span id="edgeCount">0</span> edges
    </div>
  </div>

  <div class="tooltip" id="tooltip"></div>
  <svg id="graph"></svg>

  <div class="legend">
    <div class="legend-title">Node Types</div>
    <div class="legend-item"><div class="legend-color" style="background: #4ec9b0;"></div> Struct</div>
    <div class="legend-item"><div class="legend-color" style="background: #dcdcaa;"></div> Enum</div>
    <div class="legend-item"><div class="legend-color" style="background: #c586c0;"></div> Trait</div>
    <div class="legend-item"><div class="legend-color" style="background: #569cd6;"></div> Function</div>
    <div class="legend-item"><div class="legend-color" style="background: #ce9178;"></div> Module</div>
    <div class="legend-item"><div class="legend-color" style="background: #9cdcfe;"></div> Impl</div>
  </div>

  <script src="https://d3js.org/d3.v7.min.js" nonce="${nonce}"></script>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const graph = ${JSON.stringify(graph)};
    
    const nodeColors = ${JSON.stringify(NODE_COLORS)};
    const edgeColors = ${JSON.stringify(EDGE_COLORS)};

    document.getElementById('nodeCount').textContent = graph.nodes.length;
    document.getElementById('edgeCount').textContent = graph.edges.length;

    const svg = d3.select('#graph');
    const w = window.innerWidth;
    const h = window.innerHeight - 48;
    
    const g = svg.append('g');
    const tooltip = document.getElementById('tooltip');

    const zoom = d3.zoom()
      .scaleExtent([0.1, 4])
      .on('zoom', (e) => g.attr('transform', e.transform));
    
    svg.call(zoom);

    svg.append('defs').append('marker')
      .attr('id', 'arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 22)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#555');

    const nodeById = new Map(graph.nodes.map(n => [n.id, n]));
    
    const validEdges = graph.edges.filter(e => 
      nodeById.has(e.source) && nodeById.has(e.target)
    );

    const simulation = d3.forceSimulation(graph.nodes)
      .force('link', d3.forceLink(validEdges)
        .id(d => d.id)
        .distance(100))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(w / 2, h / 2))
      .force('collision', d3.forceCollide().radius(35))
      .force('x', d3.forceX(w / 2).strength(0.05))
      .force('y', d3.forceY(h / 2).strength(0.05));

    const link = g.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(validEdges)
      .join('line')
      .attr('class', 'link')
      .attr('stroke', d => edgeColors[d.type] || '#555')
      .attr('stroke-width', d => d.type === 'calls' ? 2 : 1)
      .attr('marker-end', 'url(#arrow)');

    const node = g.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(graph.nodes)
      .join('g')
      .attr('class', d => 'node ' + d.type)
      .call(d3.drag()
        .on('start', dragStarted)
        .on('drag', dragged)
        .on('end', dragEnded));

    node.append('circle')
      .attr('r', d => d.type === 'module' ? 16 : 12)
      .attr('fill', d => nodeColors[d.type]?.fill || '#666')
      .attr('stroke', d => nodeColors[d.type]?.stroke || '#444')
      .on('mouseover', showTooltip)
      .on('mousemove', moveTooltip)
      .on('mouseout', hideTooltip)
      .on('click', (e, d) => {
        vscode.postMessage({ command: 'navigateTo', file: d.file, line: d.line });
        highlightConnected(d);
      });

    node.append('text')
      .attr('dx', 16)
      .attr('dy', 4)
      .text(d => d.label.length > 20 ? d.label.slice(0, 18) + '...' : d.label);

    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);
      
      node.attr('transform', d => \`translate(\${d.x},\${d.y})\`);
    });

    function dragStarted(event, d) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event, d) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragEnded(event, d) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    function showTooltip(event, d) {
      const color = nodeColors[d.type]?.fill || '#666';
      tooltip.innerHTML = \`
        <div class="tooltip-title">\${d.label}</div>
        <span class="tooltip-type" style="background: \${color};">\${d.type}</span>
        <div style="margin-top: 4px;">Line: \${d.line + 1}</div>
        <div class="tooltip-file">\${d.file.split('/').slice(-2).join('/')}</div>
        \${d.metadata?.visibility ? '<div>Visibility: ' + d.metadata.visibility + '</div>' : ''}
        \${d.metadata?.isAsync ? '<div>async</div>' : ''}
        \${d.metadata?.isUnsafe ? '<div style="color: #f14c4c;">unsafe</div>' : ''}
      \`;
      tooltip.style.opacity = 1;
    }

    function moveTooltip(event) {
      tooltip.style.left = (event.pageX + 15) + 'px';
      tooltip.style.top = (event.pageY - 10) + 'px';
    }

    function hideTooltip() {
      tooltip.style.opacity = 0;
    }

    function highlightConnected(d) {
      const connected = new Set([d.id]);
      
      validEdges.forEach(e => {
        if (e.source.id === d.id) connected.add(e.target.id);
        if (e.target.id === d.id) connected.add(e.source.id);
      });

      node.classed('highlighted', n => n.id === d.id)
          .classed('dimmed', n => !connected.has(n.id));
      
      link.classed('highlighted', e => e.source.id === d.id || e.target.id === d.id)
          .classed('dimmed', e => !connected.has(e.source.id) && !connected.has(e.target.id));
    }

    function resetHighlight() {
      node.classed('highlighted', false).classed('dimmed', false);
      link.classed('highlighted', false).classed('dimmed', false);
    }

    svg.on('click', (e) => {
      if (e.target === svg.node()) {
        resetHighlight();
      }
    });

    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase();
      if (!query) {
        resetHighlight();
        return;
      }

      const matching = new Set();
      graph.nodes.forEach(n => {
        if (n.label.toLowerCase().includes(query)) {
          matching.add(n.id);
        }
      });

      node.classed('highlighted', n => matching.has(n.id))
          .classed('dimmed', n => matching.size > 0 && !matching.has(n.id));
    });

    const filterCheckboxes = ['Struct', 'Enum', 'Trait', 'Function', 'Module'];
    filterCheckboxes.forEach(type => {
      document.getElementById('filter' + type).addEventListener('change', applyFilters);
    });

    function applyFilters() {
      const filters = {
        struct: document.getElementById('filterStruct').checked,
        enum: document.getElementById('filterEnum').checked,
        trait: document.getElementById('filterTrait').checked,
        function: document.getElementById('filterFunction').checked,
        module: document.getElementById('filterModule').checked,
        impl: true,
        const: true,
        type: true
      };

      node.style('display', d => filters[d.type] ? null : 'none');
      
      const visibleNodes = new Set(graph.nodes.filter(n => filters[n.type]).map(n => n.id));
      link.style('display', e => 
        visibleNodes.has(e.source.id) && visibleNodes.has(e.target.id) ? null : 'none'
      );
    }

    document.getElementById('resetZoom').addEventListener('click', () => {
      svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity);
    });

    document.getElementById('exportJson').addEventListener('click', () => {
      vscode.postMessage({ command: 'exportGraph', format: 'json' });
    });

    vscode.postMessage({ command: 'ready' });
  </script>
</body>
</html>`;
  }

  private getNonce(): string {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
      text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
  }
}
