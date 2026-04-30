import typescript from '@rollup/plugin-typescript';

export default {
  input: 'src/index.ts',
  output: [
    { file: 'dist/pylon.js', format: 'umd', name: 'Pylon' },
    { file: 'dist/pylon.esm.js', format: 'es' }
  ],
  plugins: [typescript()]
};