import { createHash } from 'node:crypto';
import { compileScript, parse } from '@vue/compiler-sfc';
import ts from 'typescript';

// Compila SFC de Vue 3 (<script setup lang="ts"> + <template> inline) a ESM para Jest 30.
export default {
  process(sourceText, sourcePath) {
    const id = createHash('sha256').update(sourcePath).digest('hex').slice(0, 8);
    const { descriptor } = parse(sourceText, { filename: sourcePath });
    const compiled = compileScript(descriptor, { id, inlineTemplate: true });
    const transpiled = ts.transpileModule(compiled.content, {
      fileName: `${sourcePath}.ts`,
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2023,
        esModuleInterop: true,
        isolatedModules: true,
      },
    });
    return { code: transpiled.outputText };
  },
  getCacheKey(sourceText, sourcePath) {
    return createHash('sha256').update(sourceText).update('\0').update(sourcePath).digest('hex');
  },
};
