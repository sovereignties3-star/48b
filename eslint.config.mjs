import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: [
      'dist/**/*',
      'packages/**/*',
      'src/packages/**/*',
      'node_modules/**/*',
      'api-workbench/**/*',
    ],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
