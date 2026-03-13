import * as vscode from 'vscode';
import { GraphBuilder } from './graphBuilder';
import { GraphPanel } from './graphPanel';

let statusBarItem: vscode.StatusBarItem;

export function activate(context: vscode.ExtensionContext) {
  console.log('Rust Knowledge Graph extension is now active');

  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  statusBarItem.text = '$(graph) Rust Graph';
  statusBarItem.tooltip = 'Show Rust Knowledge Graph';
  statusBarItem.command = 'rustKnowledgeGraph.show';
  context.subscriptions.push(statusBarItem);

  updateStatusBarVisibility();

  const showCommand = vscode.commands.registerCommand(
    'rustKnowledgeGraph.show',
    async () => {
      await buildAndShowGraph(context);
    }
  );

  const refreshCommand = vscode.commands.registerCommand(
    'rustKnowledgeGraph.refresh',
    async () => {
      if (GraphPanel.currentPanel) {
        await buildAndShowGraph(context);
      } else {
        vscode.window.showInformationMessage(
          'No Knowledge Graph panel is open. Use "Show Rust Knowledge Graph" first.'
        );
      }
    }
  );

  const config = vscode.workspace.getConfiguration('rustKnowledgeGraph');
  const autoRefresh = config.get<boolean>('autoRefresh', true);

  let saveListener: vscode.Disposable | undefined;
  
  if (autoRefresh) {
    saveListener = vscode.workspace.onDidSaveTextDocument(async (doc) => {
      if (doc.languageId === 'rust' && GraphPanel.currentPanel) {
        await buildAndShowGraph(context, true);
      }
    });
    context.subscriptions.push(saveListener);
  }

  const configListener = vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration('rustKnowledgeGraph.autoRefresh')) {
      const newConfig = vscode.workspace.getConfiguration('rustKnowledgeGraph');
      const newAutoRefresh = newConfig.get<boolean>('autoRefresh', true);

      if (saveListener) {
        saveListener.dispose();
        saveListener = undefined;
      }

      if (newAutoRefresh) {
        saveListener = vscode.workspace.onDidSaveTextDocument(async (doc) => {
          if (doc.languageId === 'rust' && GraphPanel.currentPanel) {
            await buildAndShowGraph(context, true);
          }
        });
        context.subscriptions.push(saveListener);
      }
    }
  });

  const activeEditorListener = vscode.window.onDidChangeActiveTextEditor(() => {
    updateStatusBarVisibility();
  });

  context.subscriptions.push(
    showCommand,
    refreshCommand,
    configListener,
    activeEditorListener
  );
}

async function buildAndShowGraph(
  context: vscode.ExtensionContext,
  silent: boolean = false
): Promise<void> {
  const progressOptions: vscode.ProgressOptions = {
    location: silent
      ? vscode.ProgressLocation.Window
      : vscode.ProgressLocation.Notification,
    title: 'Building Rust Knowledge Graph...',
    cancellable: true,
  };

  await vscode.window.withProgress(progressOptions, async (progress, token) => {
    try {
      progress.report({ message: 'Scanning Rust files...' });

      const builder = new GraphBuilder();

      if (token.isCancellationRequested) {
        return;
      }

      progress.report({ message: 'Analyzing symbols...' });
      const graph = await builder.buildFromWorkspace();

      if (token.isCancellationRequested) {
        return;
      }

      if (graph.nodes.length === 0) {
        if (!silent) {
          vscode.window.showWarningMessage(
            'No Rust symbols found. Make sure rust-analyzer is running and the workspace contains .rs files.'
          );
        }
        return;
      }

      progress.report({ message: 'Rendering graph...' });
      GraphPanel.createOrShow(context, graph);

      if (!silent) {
        vscode.window.showInformationMessage(
          `Knowledge Graph generated: ${graph.nodes.length} nodes, ${graph.edges.length} edges`
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      vscode.window.showErrorMessage(
        `Failed to build Knowledge Graph: ${message}`
      );
      console.error('Error building knowledge graph:', error);
    }
  });
}

function updateStatusBarVisibility(): void {
  const activeEditor = vscode.window.activeTextEditor;
  
  if (activeEditor && activeEditor.document.languageId === 'rust') {
    statusBarItem.show();
  } else {
    const hasRustFiles = vscode.workspace.textDocuments.some(
      (doc) => doc.languageId === 'rust'
    );
    
    if (hasRustFiles) {
      statusBarItem.show();
    } else {
      statusBarItem.hide();
    }
  }
}

export function deactivate() {
  if (statusBarItem) {
    statusBarItem.dispose();
  }
}
