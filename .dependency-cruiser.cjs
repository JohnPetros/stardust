/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'core-does-not-import-apps',
      severity: 'error',
      from: { path: '^packages/core/src' },
      to: { path: '^apps/(server|web|backoffice)(/|$)' },
    },
    {
      name: 'server-does-not-import-frontends',
      severity: 'error',
      from: { path: '^apps/server/src' },
      to: { path: '^apps/(web|backoffice)(/|$)' },
    },
    {
      name: 'web-does-not-import-other-apps',
      severity: 'error',
      from: { path: '^apps/web/src' },
      to: { path: '^apps/(server|backoffice)(/|$)' },
    },
    {
      name: 'backoffice-does-not-import-other-apps',
      severity: 'error',
      from: { path: '^apps/backoffice/src' },
      to: { path: '^apps/(server|web)(/|$)' },
    },
  ],
  options: {
    combinedDependencies: true,
    doNotFollow: {
      path: 'node_modules',
    },
    exclude: {
      path: [
        '(^|/)node_modules/',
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
