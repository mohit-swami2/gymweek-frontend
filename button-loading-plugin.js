import path from 'node:path';
import { transformAsync } from '@babel/core';

const runtimePath = '/src/common/utils/buttonLoading.js';

export default function buttonLoadingPlugin() {
  return {
    name: 'gymweek-button-loading',
    enforce: 'pre',
    async transform(code, id) {
      const file = id.split('?')[0];
      const normalized = file.split(path.sep).join('/');
      if (!normalized.includes('/src/') || normalized.includes('/node_modules/')) return null;
      if (!/\.(js|jsx)$/.test(file) || normalized.endsWith(runtimePath)) return null;
      if (!/\bawait\b|\.(then|catch|finally)\s*\(/.test(code)) return null;

      let changed = false;
      const result = await transformAsync(code, {
        filename: file,
        babelrc: false,
        configFile: false,
        parserOpts: { plugins: ['jsx'] },
        sourceMaps: true,
        retainLines: true,
        plugins: [({ types: t }) => ({
          visitor: {
            Program: {
              exit(program) {
                if (!changed) return;
                const names = ['__gwEnter', '__gwSettle', '__gwResume', '__gwExit', '__gwBind'];
                program.unshiftContainer('body', t.importDeclaration(
                  names.map((name) => t.importSpecifier(t.identifier(name), t.identifier(name))),
                  t.stringLiteral(runtimePath),
                ));
              },
            },
            Function(fn) {
              if (!fn.node.async || fn.node.generator) return;
              let hasAwait = false;
              fn.traverse({
                Function(inner) { inner.skip(); },
                AwaitExpression() {
                  hasAwait = true;
                },
              });
              if (!hasAwait) return;

              // Avoid transforming a function twice.
              if (fn.node.__gwTransformed) return;
              fn.node.__gwTransformed = true;

              const frame = fn.scope.generateUidIdentifier('gwFrame');
              const frameRef = () => t.cloneNode(frame);

              if (!t.isBlockStatement(fn.node.body)) {
                fn.node.body = t.blockStatement([t.returnStatement(fn.node.body)]);
              }

              const body = fn.node.body;
              const statements = body.body;
              fn.traverse({
                Function(inner) { inner.skip(); },
                AwaitExpression: {
                  exit(awaitPath) {
                    const node = awaitPath.node;
                    if (node.__gwWrapped) return;
                    node.__gwWrapped = true;
                    node.argument = t.callExpression(t.identifier('__gwSettle'), [node.argument, frameRef()]);
                    awaitPath.replaceWith(t.callExpression(t.identifier('__gwResume'), [node, frameRef()]));
                  },
                },
              });

              body.body = [
                t.variableDeclaration('const', [
                  t.variableDeclarator(frame, t.callExpression(t.identifier('__gwEnter'), [])),
                ]),
                t.tryStatement(
                  t.blockStatement(statements),
                  null,
                  t.blockStatement([
                    t.expressionStatement(t.callExpression(t.identifier('__gwExit'), [frameRef()])),
                  ]),
                ),
              ];
              changed = true;
            },
            'CallExpression|OptionalCallExpression'(call) {
              const callee = call.node.callee;
              if (!t.isMemberExpression(callee) && !t.isOptionalMemberExpression(callee)) return;
              if (callee.computed || !t.isIdentifier(callee.property)) return;
              if (!['then', 'catch', 'finally'].includes(callee.property.name)) return;

              call.node.arguments = call.node.arguments.map((arg) => {
                if (t.isSpreadElement(arg) || t.isNullLiteral(arg)) return arg;
                if (t.isCallExpression(arg) && t.isIdentifier(arg.callee, { name: '__gwBind' })) return arg;
                changed = true;
                return t.callExpression(t.identifier('__gwBind'), [arg]);
              });
            },
          },
        })],
      });

      if (!changed || !result) return null;
      return { code: result.code, map: result.map };
    },
  };
}
