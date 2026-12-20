module.exports = {
  testEnvironment: 'node',
  testTimeout: 30000,
  globalSetup: '<rootDir>/tests/globalSetup.js',
  globalTeardown: '<rootDir>/tests/globalTeardown.js',
  maxWorkers: '50%'
};
