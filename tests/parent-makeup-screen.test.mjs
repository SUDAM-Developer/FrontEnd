import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const moduleUrl = (text) => `data:text/javascript;base64,${Buffer.from(text).toString('base64')}`;
const native = moduleUrl(
  `import {createElement} from ${JSON.stringify(pathToFileURL(require.resolve('react')).href)};
export const Pressable='button', Text='span', View='div';
export const ScrollView=({children})=>createElement('div',null,children), SafeAreaView=ScrollView;
export const useSafeAreaInsets=()=>({bottom:0});`,
);
const components =
  moduleUrl(`import {createElement} from ${JSON.stringify(pathToFileURL(require.resolve('react')).href)};
export const BottomDim=()=>null, AppGraphic=()=>null, NotificationThumbnail=()=>null;
export const ActionButton=({label,disabled})=>createElement('button',{disabled},label);
export const useSubmission=()=>({pending:false,error:false,run:()=>{}});export const s={};`);
const model = pathToFileURL(
  new URL('../src/features/parent-links/makeupModel.ts', import.meta.url).pathname,
).href;
let source = await readFile(
  new URL('../src/features/parent-links/ParentMakeupScreen.tsx', import.meta.url),
  'utf8',
);
source = source
  .replaceAll("'react'", JSON.stringify(pathToFileURL(require.resolve('react')).href))
  .replaceAll("'react-native'", JSON.stringify(native))
  .replaceAll("'react-native-safe-area-context'", JSON.stringify(native))
  .replaceAll("'./makeupModel'", JSON.stringify(model));
source = source.replace(/from '(@\/[^']+|\.\/styles)'/g, `from ${JSON.stringify(components)}`);
let compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
  },
}).outputText;
compiled = compiled.replaceAll(
  '"react/jsx-runtime"',
  JSON.stringify(pathToFileURL(require.resolve('react/jsx-runtime')).href),
);
const { ParentMakeupScreen } = await import(moduleUrl(compiled));
const base = {
  canceledDate: '2026-12-28',
  status: 'SELECTED',
  candidates: [],
  selectedDate: '2026-12-30',
  selectedStartTime: '18:10',
};
function render(data, justConfirmed = false) {
  return renderToStaticMarkup(
    createElement(ParentMakeupScreen, {
      data,
      justConfirmed,
      onAnswer: async () => data,
      onAnswered: () => {},
    }),
  );
}
test('확정 화면은 최신 날짜·시간을 표시하고 날짜 요청 버튼을 숨긴다', () => {
  const html = render(base);
  assert.match(html, /12월 30일 \(수\) 18:10/);
  assert.match(html, /이미 일정이 확정되었어요/);
  assert.doesNotMatch(html, /다른 날짜 요청하기/);
  assert.match(render(base, true), /보강 일정이 확정되었어요/);
});
test('다시 휴강된 확정 화면은 후보 시각 없이 표시하고 만료 화면에는 날짜 요청을 남긴다', () => {
  const html = render({ ...base, selectedDate: null, selectedStartTime: null });
  assert.doesNotMatch(html, /18:10|다른 날짜 요청하기/);
  assert.match(html, /현재 확인할 수 없어요/);
  assert.match(
    render({
      ...base,
      status: 'SENT',
      candidates: [{ index: 0, date: '2026-12-30', startTime: '18:00', isExpired: true }],
    }),
    /다른 날짜 요청하기/,
  );
});

test('미확정 후보 선택 화면에는 확정 버튼을 제공하고 선택 전에는 비활성화한다', () => {
  const html = render({
    ...base,
    status: 'SENT',
    selectedDate: null,
    selectedStartTime: null,
    candidates: [{ index: 0, date: '2026-12-30', startTime: '18:00', isExpired: false }],
  });
  assert.match(html, /이 날짜로 확정하기/);
  assert.match(html, /<button disabled="">이 날짜로 확정하기<\/button>/);
});
