import { workspaceRoot } from '@nx/devkit';
import { NxAppWebpackPlugin } from '@nx/webpack/app-plugin';
import { join } from 'node:path';
import type { Compiler } from 'webpack';

export const plugins = (type: 'app' | 'lib', assets: boolean = false) => [
  new NxAppWebpackPlugin({
    target: 'node',
    compiler: 'tsc',
    main: type === 'app' ? './src/main.ts' : './src/index.ts',
    tsConfig: type === 'app' ? './tsconfig.app.json' : './tsconfig.lib.json',
    optimization: true,
    outputHashing: 'none',
    generatePackageJson: true,
    sourceMap: true,
    assets: assets
      ? [
          {
            glob: '*.proto',
            input: join(workspaceRoot, 'libs/grpc/src/lib/proto'),
            output: 'proto',
          },
        ]
      : undefined,
  }),
  {
    apply(compiler: Compiler) {
      const prevExternals = compiler.options.externals;
      if (Array.isArray(prevExternals)) {
        compiler.options.externals = prevExternals.map((ext) =>
          typeof ext === 'function'
            ? (data, callback) => {
                if (data.request?.startsWith('@dispatcher/')) {
                  return callback();
                }
                return ext(data, callback);
              }
            : ext,
        );
      }
    },
  },
];
