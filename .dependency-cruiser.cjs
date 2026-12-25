/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'core-does-not-import-apps',
      severity: 'error',
      from: { path: '^packages/core/src' },
      to: { path: '^apps/(server|web|backoffice|backoffice-cli)(/|$)' },
    },
    {
      name: 'server-does-not-import-frontends',
      severity: 'error',
      from: { path: '^apps/server/src' },
      to: { path: '^apps/(web|backoffice|backoffice-cli)(/|$)' },
    },
    {
      name: 'web-does-not-import-other-apps',
      severity: 'error',
      from: { path: '^apps/web/src' },
      to: { path: '^apps/(server|backoffice|backoffice-cli)(/|$)' },
    },
    {
      name: 'backoffice-does-not-import-other-apps',
      severity: 'error',
      from: { path: '^apps/backoffice/src' },
      to: { path: '^apps/(server|web|backoffice-cli)(/|$)' },
    },
    {
      name: 'backoffice-cli-does-not-import-other-apps',
      severity: 'error',
      from: { path: '^apps/backoffice-cli/src' },
      to: { path: '^apps/(server|web|backoffice)(/|$)' },
    },
    {
      name: 'backoffice-cli-does-not-access-the-database',
      severity: 'error',
      from: { path: '^apps/backoffice-cli/src' },
      to: { path: '(^|node_modules/)(@supabase/|drizzle-orm(/|@|$)|postgres(/|@|$))' },
    },
  ],
  options: {
    combinedDependencies: true,
    doNotFollow: {
      path: 'node_modules',
    },
    // Packages from node_modules stay in the graph as leaves (see `doNotFollow`), so
    // that rules can forbid them.
    exclude: {
      path: [
        '(^|/)(build|coverage|\\.next|\\.react-router)/',
        '\\.(test|spec)\\.[cm]?[jt]sx?$',
      ],
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'require', 'node', 'default'],
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'],
    },
    skipAnalysisNotInRules: true,
  },
}
