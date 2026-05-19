module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    ['@babel/plugin-proposal-decorators', { legacy: true }],
    ['module:react-native-dotenv', {
      moduleName: '@env',
      path: '.env',
    }],
    ['@babel/plugin-proposal-class-properties', { loose: true }],
    '@babel/plugin-transform-export-namespace-from',
    [
      'module-resolver',
      {
        root: ['./src'],
        extensions: ['.ts', '.tsx', '.js', '.jsx'],
        alias: {
          '@app': './src/app',
          '@modules': './src/modules',
          '@services': './src/services',
          '@infrastructure': './src/infrastructure',
          '@shared': './src/shared',
          '@store': './src/store',
          '@hooks': './src/hooks',
          '@typings': './src/types',
          '@utils': './src/utils',
        },
      },
    ],
    'babel-plugin-transform-typescript-metadata',
  ],
};
