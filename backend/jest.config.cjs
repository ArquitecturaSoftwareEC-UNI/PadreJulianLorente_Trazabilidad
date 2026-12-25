// Dos proyectos separados para que un error haga fallar un solo control (contracts/controles.md).
// Sin diagnósticos de tipos: esos errores los informa solo el control «tipos».
const comun = {
  rootDir: __dirname,
  testEnvironment: 'node',
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json', diagnostics: false }] },
};

module.exports = {
  projects: [
    { ...comun, displayName: 'unit', testMatch: ['<rootDir>/test/unit/**/*.spec.ts'] },
    { ...comun, displayName: 'architecture', testMatch: ['<rootDir>/test/architecture/*.spec.ts'] },
    // Necesita PostgreSQL; se ejecuta en serie («--runInBand») porque comparte una sola base de pruebas.
    { ...comun, displayName: 'integration', testMatch: ['<rootDir>/test/integration/**/*.spec.ts'] },
  ],
};
