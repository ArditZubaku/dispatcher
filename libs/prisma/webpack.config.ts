const { join } = require('node:path');
const { plugins } = require('@dispatcher/webpack');

module.exports = {
  output: {
    path: join(__dirname, '../../dist/libs/prisma'),
    clean: true,
    ...(process.env['NODE_ENV'] !== 'production' && {
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    }),
  },
  plugins: plugins('lib'),
};
