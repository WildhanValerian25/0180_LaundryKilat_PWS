module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFiles: ['<rootDir>/tests/setup/env.js'],
  globalSetup: '<rootDir>/tests/setup/database.js',
  collectCoverageFrom: ['src/**/*.js', '!src/server.js', '!src/migrations/**', '!src/seeders/**'],
};
