// Dos proyectos separados para que un error haga fallar un solo control (contracts/controles.md).
// Sin diagnósticos de tipos: esos errores los informa solo el control «tipos».
// «openid-client» y sus dos dependencias son solo ESM: Jest necesita convertirlas (specs/004, research R-01).
const SOLO_ESM = '(openid-client|oauth4webapi|jose)';

const comun = {
  rootDir: __dirname,
  testEnvironment: 'node',
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json', diagnostics: false }],
    [`node_modules[\\\\/]${SOLO_ESM}[\\\\/].+\\.js$`]: [
      'ts-jest',
      { tsconfig: { allowJs: true, module: 'commonjs', target: 'ES2023' }, diagnostics: false },
    ],
  },
  transformIgnorePatterns: [`node_modules[\\\\/](?!${SOLO_ESM}[\\\\/])`],
};

module.exports = {
  projects: [
    { ...comun, displayName: 'unit', testMatch: ['<rootDir>/test/unit/**/*.spec.ts'] },
    { ...comun, displayName: 'architecture', testMatch: ['<rootDir>/test/architecture/*.spec.ts'] },
    // Necesita PostgreSQL; se ejecuta en serie («--runInBand») porque comparte una sola base de pruebas.
    { ...comun, displayName: 'integration', testMatch: ['<rootDir>/test/integration/**/*.spec.ts'] },
  ],
};
