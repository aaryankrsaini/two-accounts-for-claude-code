// Turns a copy of the official extension into a second one that can load beside it.
// New names must not contain the old ones: the official code matches parts of names.
const NAMES = [
  [/claudeVSCode/g, 'claude2VSCode'],
  [/claudePlanPreview/g, 'claude2PlanPreview'],
  [/claudePicture/g, 'claude2Picture'],
  [/claude-blank/g, 'claude2-blank'],
  [/_claude_vscode_fs/g, '_claude2_vscode_fs'],
  [/_claude_fs/g, '_claude2_fs'],
  [/claude-vscode\./g, 'claude2-vscode.'],
  [/claude-code-hunks/g, 'claude2-code-hunks'],
  [/\bclaudeCode\b/g, 'claude2Code'],
  [/claude-code:/g, 'claude2-code:'],
  [/claude-code\.(?=insertAtMentioned|acceptProposedDiff|rejectProposedDiff|viewingProposedDiff)/g, 'claude2-code.'],
];
// The code builds some names from a bare prefix. Only these places: elsewhere the bare
// "claude-vscode" tells Anthropic and Claude which client this is, and stays truthful.
const CODE_ONLY = [
  // Same-named log channels write into one file.
  [/createOutputChannel\("Claude VSCode"/g, 'createOutputChannel("Claude 2 VSCode"'],
  [/(\b[\w$]+\()"claude-(vscode|code)"(?=,[\w$]+\.(?:scheme|subscriptions)\))/g, '$1"claude2-$2"'],
  [/getConfiguration\("claude-code"\)/g, 'getConfiguration("claude2-code")'],
  // The status bar button. Which icon it gets depends on the editor's version.
  [/"(\\u273b|\$\(claude\)) Claude Code"/g, '"$$(comment-discussion) Claude 2 Code"'],
  [/\.name="Claude Code",/g, '.name="Claude 2 Code",'],
  [/label:"Claude Code, Open Claude Code"/g, 'label:"Claude 2 Code, Open Claude 2 Code"'],
  [/tooltip="Open Claude Code"/g, 'tooltip="Open Claude 2 Code"'],
];
const MANIFEST_ONLY = [[/\bclaude-(sidebar|sessions-sidebar)/g, 'claude2-$1']];
// Icons are cached by path, so each color has its own folder of logos.
const LOGO_PATHS = [
  [/"resources","claude-logo\.svg"/g, '"resources","tint-blue","claude-logo.svg"'],
  [/"resources",([\w$]+\[[\w$]+\]\))/g, '"resources","tint-blue",$1'],
];

// Claude's orange and its darker shades, as account 2's blue. Warnings and charts keep their colors.
const COLORS = [
  [/#d97757/gi, '#4C8DFF'],
  [/#c6613f/gi, '#2F6FE0'],
  [/#be684d/gi, '#3D78DB'],
  [/(--app-brand-text:oklch\(from var\(--tone\)\s*l c )45\)/g, '$1262)'],
];

// Added to the end of each stylesheet. Two more colors reach the panel from outside its own:
// the editor theme's accent, and the error color, which the panel also uses for Auto mode.
// Real errors and Bypass permissions stay red. Selected rows and the dots beside messages follow
// the color too, except the dots that mean failed, warning or still working.
// File names in tool steps stay plain text.
const BLUE_STYLE = `
html{--vscode-focusBorder:#4C8DFF!important;--vscode-inputOption-activeBorder:#4C8DFF!important;--vscode-button-background:#2F6FE0!important;--vscode-button-hoverBackground:#3D78DB!important;--vscode-button-foreground:#fff!important;--vscode-textLink-foreground:#4C8DFF!important;--vscode-textLink-activeForeground:#4C8DFF!important;--vscode-progressBar-background:#4C8DFF!important;--vscode-list-activeSelectionBackground:color-mix(in srgb,#4C8DFF 26%,transparent)!important;--vscode-list-inactiveSelectionBackground:color-mix(in srgb,#4C8DFF 18%,transparent)!important;--vscode-list-hoverBackground:color-mix(in srgb,#4C8DFF 12%,transparent)!important;--vscode-menu-selectionBackground:color-mix(in srgb,#4C8DFF 26%,transparent)!important;--vscode-list-activeSelectionForeground:var(--vscode-foreground)!important;--vscode-list-inactiveSelectionForeground:var(--vscode-foreground)!important;--vscode-menu-selectionForeground:var(--vscode-foreground)!important}
[class*=timelineMessage_]:not([class*=dotFailure_],[class*=dotWarning_],[class*=dotProgress_]):before,[data-look=new] [class*=timelineMessage_][class*=dotSuccess_]:before{background-color:#4C8DFF}
[class*=toolNameTextSecondary_] a,[class*=diagnosticSubtitle_]{color:var(--vscode-foreground)!important}
[class*=toolNameTextSecondary_] a:hover{text-decoration:underline!important}
[class*=container_][data-permission-mode=auto] [class*=icon_]{color:var(--app-claude-orange)}
[class*=inputContainer_][data-permission-mode=auto]:focus-within{--focus-ring-color:var(--app-claude-orange)}
[class*=sendButton_][data-permission-mode=auto]{background-color:var(--app-claude-clay-button-orange)}
[class*=sendButton_][data-permission-mode=auto] :is([class*=sendIcon_],[class*=stopIcon_]){color:var(--app-claude-ivory)}
`;

const LOCK = 'var {process,require}=module.require("./account-2/account-lock").lock(module);';

function apply(text, rules, mustMatch) {
  for (const [pattern, to] of rules) {
    if (mustMatch && text.search(pattern) === -1) {
      throw new Error(`The official extension changed: ${pattern} not found. The copy was not built.`);
    }
    text = text.replace(pattern, to);
  }
  return text;
}

const recolor = (text) => apply(text, COLORS, false);
const recolorStyle = (text) => recolor(text) + BLUE_STYLE;
const renameCode = (text) => apply(text, NAMES, false);
const transformCode = (text) => LOCK + apply(text, [...NAMES, ...CODE_ONLY, ...LOGO_PATHS], true);

function transformManifest(original) {
  const p = JSON.parse(apply(JSON.stringify(original), [...NAMES, ...MANIFEST_ONLY], false));
  delete p.scripts;
  delete p.__metadata;
  Object.assign(p, {
    name: 'claude-code-account-2',
    publisher: 'local',
    displayName: 'Claude 2 Code',
    icon: 'resources/two-accounts.png',
    description: 'Use a second Claude account at the same time as your first. Local, unofficial copy; do not share.',
    private: true,
    main: './account-2/panel-main.js',
  });
  const c = p.contributes;
  // The official extension already provides these; shortcuts stay with account 1.
  for (const key of ['languages', 'jsonValidation', 'configurationDefaults', 'keybindings']) delete c[key];
  const isUpdate = (item) => item.command === 'claude2-vscode.update';
  c.commands = c.commands.filter((item) => !isUpdate(item));
  for (const [name, items] of Object.entries(c.menus ?? {})) c.menus[name] = items.filter((item) => !isUpdate(item));

  const label = (item, key) => { if (typeof item?.[key] === 'string') item[key] = item[key].replace(/Claude Code/g, 'Claude 2'); };
  c.commands.forEach((item) => { label(item, 'title'); label(item, 'shortTitle'); });
  [c.configuration].flat().forEach((item) => label(item, 'title'));
  Object.values(c.viewsContainers ?? {}).flat().forEach((item) => label(item, 'title'));
  Object.values(c.views ?? {}).flat().forEach((item) => label(item, 'name'));
  for (const { icon } of c.commands) {
    for (const theme of ['light', 'dark']) if (icon?.[theme]) icon[theme] = icon[theme].replace(/^resources\/(?=claude-logo\.svg$)/, 'resources/tint-blue/');
  }
  const sessions = c.views?.['claude2-sessions-sidebar'];
  if (!sessions) throw new Error('The official extension changed: session list not found. The copy was not built.');
  sessions.forEach((view) => { view.initialSize = 5; });
  sessions.push({ type: 'webview', id: 'claude2AccountColor', name: 'Color', initialSize: 1 });
  return p;
}

module.exports = { recolor, recolorStyle, renameCode, transformCode, transformManifest };
