import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Test Suite', () => {
  vscode.window.showInformationMessage('Starting extension tests.');

  test('Extension should be present', () => {
    const extension = vscode.extensions.getExtension('kalanamith.rust-knowledge-graph');
    assert.ok(extension, 'Extension should be installed');
  });

  test('Extension should activate', async () => {
    const extension = vscode.extensions.getExtension('kalanamith.rust-knowledge-graph');
    if (extension) {
      await extension.activate();
      assert.ok(extension.isActive, 'Extension should be active');
    }
  });

  test('Commands should be registered', async () => {
    const commands = await vscode.commands.getCommands(true);
    
    assert.ok(
      commands.includes('rustKnowledgeGraph.show'),
      'Show command should be registered'
    );
    assert.ok(
      commands.includes('rustKnowledgeGraph.refresh'),
      'Refresh command should be registered'
    );
  });
});
