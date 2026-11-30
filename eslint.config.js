// ESLint flat config using Expo's recommended rules. Run with `npx expo lint`.
const expoConfig = require('eslint-config-expo/flat');
const { defineConfig, globalIgnores } = require('eslint/config');

module.exports = defineConfig([
  expoConfig,
  globalIgnores(['dist/*', 'server/*', '.expo/*', 'tests/*']),
]);
