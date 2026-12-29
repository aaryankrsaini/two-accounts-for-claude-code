const test = require('node:test');
const assert = require('node:assert');
const { recolor, recolorStyle, renameCode, transformCode, transformManifest } = require('../lib/panel-copy');

// Every name the real extension uses, in the shape it uses it.
const SAMPLE = [
  'var __EXT_BUNDLE_URL = 1;',
  'gh("claude-vscode.editor.open",f);`claude-vscode.sideBar.${x}`;"_claude-vscode.fixProblem";',
  '"claudeVSCodePanel";"claudeVSCodeSidebar";"claudeVSCodeSessionsList";"claudePlanPreview";"claudePicture";"claude-blank";',
  'getConfiguration("claudeCode");"claudeCode.newLook";getConfiguration("claude-code");',
  '"_claude_vscode_fs_right";"_claude_fs_right";"claude-code:doesNotSupportSecondarySidebar";"claude-code.insertAtMentioned";',
  'vG("claude-vscode",o.scheme);wG("claude-vscode",e.subscriptions);vG("claude-code",s.scheme);wG("claude-code",e.subscriptions);',
  '"claude-code-hunks";createOutputChannel("Claude VSCode",{log:!0});',
  'join(p,"resources","claude-logo.svg");join(p,"resources",Amt[e])',
  'n.CLAUDE_CODE_ENTRYPOINT="claude-vscode";"mcp__claude-vscode__getDiagnostics";{name:"claude-code",title:"x"}',
  String.raw`R.name="Claude Code",R.text="\u273b Claude Code";"$(claude) Claude Code";{label:"Claude Code, Open Claude Code"};R.tooltip="Open Claude Code"`,
].join('\n');

test('editor names are renamed and never contain the original name', () => {
  const out = transformCode(SAMPLE);
  for (const old of ['claudeVSCode', 'claudePicture', 'claudePlanPreview', 'claude-blank', 'claude-vscode.', 'claudeCode', 'claude-code.', 'claude-code:', '_claude_vscode_fs', '_claude_fs', 'claude-code-hunks']) {
    assert.ok(!out.includes(old), old);
  }
  assert.match(out, /vG\("claude2-vscode",o\.scheme\)/);
  assert.match(out, /wG\("claude2-code",e\.subscriptions\)/);
  assert.match(out, /createOutputChannel\("Claude 2 VSCode"/);
  assert.match(out, /getConfiguration\("claude2-code"\)/);
});

test('client name and tool names stay as they are', () => {
  const out = transformCode(SAMPLE);
  assert.ok(out.includes('CLAUDE_CODE_ENTRYPOINT="claude-vscode"'));
  assert.ok(out.includes('mcp__claude-vscode__getDiagnostics'));
  assert.ok(out.includes('{name:"claude-code",title:"x"}'));
});

test('the status bar button says Claude 2 Code with either icon', () => {
  const out = transformCode(SAMPLE);
  assert.ok(out.includes(String.raw`R.name="Claude 2 Code",R.text="$(comment-discussion) Claude 2 Code";"$(comment-discussion) Claude 2 Code"`));
  assert.ok(out.includes('{label:"Claude 2 Code, Open Claude 2 Code"};R.tooltip="Open Claude 2 Code"'));
});

test('tab logos come from the color folder', () => {
  assert.ok(transformCode(SAMPLE).includes('join(p,"resources","tint-blue","claude-logo.svg");join(p,"resources","tint-blue",Amt[e])'));
});

test('account lock runs before the extension code', () => {
  assert.ok(transformCode(SAMPLE).startsWith('var {process,require}=module.require("./account-2/account-lock").lock(module);'));
});

test('a missing name stops the build', () => {
  assert.throws(() => transformCode(SAMPLE.replace('"claude-blank"', '""')), /claude-blank/);
});

test('page text only has its setting names changed', () => {
  assert.strictEqual(renameCode('"claude-vscode-draft";claudeCode.claudeProcessWrapper'), '"claude-vscode-draft";claude2Code.claudeProcessWrapper');
});

test('orange becomes blue, see-through shades included, and warnings stay', () => {
  assert.strictEqual(recolor('#D97757;#d977571a;#c6613f;#f97316'), '#4C8DFF;#4C8DFF1a;#2F6FE0;#f97316');
  assert.strictEqual(recolor('--app-brand-text:oklch(from var(--tone)l c 45)'), '--app-brand-text:oklch(from var(--tone)l c 262)');
});

test('Auto mode and the theme accent become blue, Bypass permissions does not', () => {
  const out = recolorStyle('html{--app-claude-orange:#d97757}');
  assert.ok(out.startsWith('html{--app-claude-orange:#4C8DFF}'));
  assert.match(out, /--vscode-button-background:#2F6FE0!important/);
  assert.match(out, /sendButton_\]\[data-permission-mode=auto\]\{background-color/);
  assert.ok(!out.includes('bypassPermissions'));
  assert.match(out, /--vscode-list-activeSelectionBackground:color-mix\(in srgb,#4C8DFF/);
  assert.match(out, /toolNameTextSecondary_\] a,[^{]*\{color:var\(--vscode-foreground\)!important\}/);
  assert.match(out, /dotSuccess_\]:before\{background-color:#4C8DFF\}/);
});

test('manifest gets its own identity and gives shortcuts and file types back', () => {
  const out = transformManifest({
    name: 'claude-code', publisher: 'Anthropic', displayName: 'x', version: '1.2.3', scripts: {}, __metadata: {}, main: './start.js',
    activationEvents: ['onStartupFinished', 'onWebviewPanel:claudeVSCodePanel'],
    contributes: {
      languages: [], jsonValidation: [], configurationDefaults: {}, keybindings: [{ command: 'claude-vscode.focus' }],
      commands: [{ command: 'claude-vscode.update', title: 'Claude Code: Update Extension' }, { command: 'claude-vscode.editor.open', title: 'Claude Code: Open in New Tab', icon: { light: 'resources/claude-logo.svg', dark: 'resources/claude-logo.svg' } }],
      menus: { commandPalette: [{ command: 'claude-vscode.update', when: 'claude-vscode.updateSupported' }] },
      configuration: { title: 'Claude Code', properties: { 'claudeCode.newLook': {} } },
      viewsContainers: { activitybar: [{ id: 'claude-sidebar', title: 'Claude Code' }, { id: 'claude-sessions-sidebar', title: 'Claude Code' }] },
      views: { 'claude-sidebar': [{ id: 'claudeVSCodeSidebar', name: 'Claude Code' }], 'claude-sessions-sidebar': [{ id: 'claudeVSCodeSessionsList', name: 'Sessions' }] },
    },
  });
  assert.strictEqual(`${out.publisher}.${out.name}`, 'local.claude-code-account-2');
  assert.strictEqual(out.version, '1.2.3');
  assert.strictEqual(out.displayName, 'Claude 2 Code');
  assert.strictEqual(out.icon, 'resources/two-accounts.png');
  const c = out.contributes;
  for (const k of ['languages', 'jsonValidation', 'configurationDefaults', 'keybindings']) assert.ok(!(k in c), k);
  assert.deepStrictEqual(c.commands, [{ command: 'claude2-vscode.editor.open', title: 'Claude 2: Open in New Tab', icon: { light: 'resources/tint-blue/claude-logo.svg', dark: 'resources/tint-blue/claude-logo.svg' } }]);
  assert.deepStrictEqual(c.menus.commandPalette, []);
  assert.deepStrictEqual(Object.keys(c.configuration.properties), ['claude2Code.newLook']);
  assert.deepStrictEqual(Object.keys(c.views), ['claude2-sidebar', 'claude2-sessions-sidebar']);
  assert.deepStrictEqual(c.views['claude2-sessions-sidebar'].map((v) => v.id), ['claude2VSCodeSessionsList', 'claude2AccountColor']);
  assert.strictEqual(out.main, './account-2/panel-main.js');
  assert.strictEqual(c.viewsContainers.activitybar[0].title, 'Claude 2');
  assert.ok(!('scripts' in out) && !('__metadata' in out));
});
