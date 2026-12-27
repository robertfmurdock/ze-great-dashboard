import parser from '@babel/eslint-parser'
import hooks from 'eslint-plugin-react-hooks'

function clientFiles(extension, plugins) {
  return {
    files: [`packages/client/src/**/*.${extension}`],
    languageOptions: {
      parser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: { parserOpts: { plugins } },
      },
    },
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/purity': 'error',
      'react-hooks/use-memo': 'error',
    },
  }
}

export default [clientFiles('ts', ['typescript']), clientFiles('tsx', ['typescript', 'jsx'])]
