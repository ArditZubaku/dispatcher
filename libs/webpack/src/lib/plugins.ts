import { workspaceRoot } from '@nx/devkit';
import { NxAppWebpackPlugin } from '@nx/webpack/app-plugin';
import { join } from 'node:path';

export const plugins = [
  new NxAppWebpackPlugin({
    target: 'node',
    compiler: 'tsc',
    main: './src/main.ts',
    tsConfig: './tsconfig.app.json',
    optimization: true,
    outputHashing: 'none',
    generatePackageJson: true,
    sourceMap: true,
    assets: [
      {
        glob: '*.proto',
        input: join(workspaceRoot, 'proto'),
        output: 'proto',
      },
    ],
  }),
];
