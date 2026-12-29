import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import {
  parseLessonUpdate,
  parseSessionHomework,
} from '../src/features/parent-links/sessionDocumentModel.ts';
import {
  parseParentInvoice,
  parseParentTutoring,
} from '../src/features/parent-links/publicModel.ts';
const require = createRequire(import.meta.url);
const react = pathToFileURL(require.resolve('react')).href;
const url = (text) => `data:text/javascript;base64,${Buffer.from(text).toString('base64')}`;
const native = url(`import {createElement} from ${JSON.stringify(react)};
export const View=({children})=>createElement('div',null,children), ScrollView=View, SafeAreaView=View;
export const Text=({children,role})=>createElement('span',{role},children);
export const Pressable=({children,accessibilityLabel})=>createElement('button',{'aria-label':accessibilityLabel},children);
export const StyleSheet={create:x=>x,hairlineWidth:1}, useWindowDimensions=()=>({width:390});`);
const components = url(`import {createElement} from ${JSON.stringify(react)};
export const AppGraphic=({name,size})=>createElement('div',{'data-graphic':name,'data-size':size});
export const ActionButton=({label,disabled,loading})=>createElement('button',{disabled:disabled||loading},label);
export const useLocalSearchParams=()=>({}), useApiResource=()=>({}), getSessionDocument=()=>{}, getParentInvoice=()=>{}, requestParentConfirmation=()=>{}, apiMessage=()=>'', copyText=()=>{}, useSubmission=()=>({}), ApiState=()=>null, ParentLinkState=()=>null, publicStyles={}, getParentTutoring=()=>{}, getParentCalendarSubscription=()=>{}, getParentReport=()=>{}, CalendarSubscriptionSheet=()=>null, Toast=()=>null, ParentLessonPlan=()=>null, HomeworkConsentCard=()=>createElement('div',null,'숙제 알림 수신 동의');
export const semantic=new Proxy({}, {get:()=>new Proxy({}, {get:()=>new Proxy({}, {get:()=>''})})});
export const typography={heading:{1:{bold:{}}},body:{1:{bold:{}},2:{bold:{},semiBold:{}},3:{bold:{},medium:{},semiBold:{}},4:{medium:{},semiBold:{}},5:{medium:{},semiBold:{}}},caption:{1:{medium:{},semiBold:{}}}};`);
const actual = (file) => new URL(file, import.meta.url).href;
async function compile(file, imports = {}) {
  let source = await readFile(new URL(file, import.meta.url), 'utf8');
  source = source.replace(
    /from '([^']+)'/g,
    (_m, spec) =>
      `from ${JSON.stringify(imports[spec] ?? (spec === 'react' ? react : spec === 'react-native' || spec === 'react-native-safe-area-context' ? native : components))}`,
  );
  const code = ts
    .transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    })
    .outputText.replaceAll(
      '"react/jsx-runtime"',
      JSON.stringify(pathToFileURL(require.resolve('react/jsx-runtime')).href),
    );
  return url(code);
}
const frame = await compile('../src/features/parent-links/PublicDocumentFrame.tsx');
const { SessionDocumentScreen } = await import(
  await compile('../src/features/parent-links/SessionDocumentLink.tsx', {
    './PublicDocumentFrame': frame,
    './makeupModel': actual('../src/features/parent-links/makeupModel.ts'),
    '@/features/report/types': actual('../src/features/report/types.ts'),
  })
);
const { ParentInvoiceDocumentScreen } = await import(
  await compile('../src/features/parent-links/ParentInvoiceLink.tsx', {
    './PublicDocumentFrame': frame,
    './publicModel': actual('../src/features/parent-links/publicModel.ts'),
  })
);
const renderSession = (document) =>
  renderToStaticMarkup(createElement(SessionDocumentScreen, { document }));
const renderInvoice = (data) =>
  renderToStaticMarkup(
    createElement(ParentInvoiceDocumentScreen, {
      data,
      message: '',
      pending: false,
      onCopy: () => {},
      onConfirm: () => {},
    }),
  );
test('숙제 링크는 시안의 안내 제목, 완료 그래픽, 교재·숙제 값과 확인 버튼을 렌더링한다', () => {
  const html = renderSession({
    kind: 'homework',
    data: parseSessionHomework({
      teacherName: '테스트',
      date: '2026-09-30',
      textbooks: ['테스트 교재'],
      nextHomework: null,
    }),
  });
  assert.match(html, /다음 숙제 안내/);
  assert.match(html, /data-graphic="finished" data-size="114"/);
  assert.match(html, /다음 수업까지 할 숙제예요/);
  assert.match(html, /테스트 교재/);
  assert.match(html, /등록된 다음 숙제가 없어요/);
  assert.match(html, /확인했어요/);
});
test('수업 근황은 서버의 수업·진도 데이터만 표시하고 비공개 메모는 노출하지 않는다', () => {
  const data = parseLessonUpdate({
    studentName: '김테스트',
    teacherName: '테스트',
    date: '2026-09-30',
    cycle: { noInCycle: 7, settlementSessionCount: 8 },
    understanding: 'HIGH',
    previousHomeworkResult: 'DONE',
    progress: [{ textbookName: '테스트 교재', startLabel: '4강', endLabel: '5강' }],
    nextHomework: null,
    recentUpdates: [],
    observationMemo: '절대 노출 금지',
  });
  const html = renderSession({ kind: 'lesson-update', data });
  assert.match(html, /수업 근황/);
  assert.match(html, /7\/8/);
  assert.match(html, /테스트 교재/);
  assert.match(html, /5강/);
  assert.match(html, /선생님 코멘트/);
  assert.doesNotMatch(html, /절대 노출 금지/);
});
test('교육비 안내는 시안의 입금 그래픽과 세 금액 행, 계좌 복사, 실제 요청 가능 상태를 렌더링한다', () => {
  const data = parseParentInvoice(
    {
      invoiceId: 1,
      invoiceName: '첫 8회차',
      studentName: '테스트',
      teacherName: '테스트',
      amount: 360000,
      paymentTiming: 'PREPAID',
      settlementSessionCount: 8,
      adjustmentReason: null,
      status: 'PARTIAL',
      paidAmount: 120000,
      balance: 240000,
      confirmRequestedAt: null,
      account: { bankName: '국민', accountNumber: '00000000000001', accountHolder: '테스트' },
    },
    '1',
  );
  const html = renderInvoice(data);
  assert.match(html, /data-graphic="payment" data-size="114"/);
  for (const text of [
    '총 교육비',
    '360,000원',
    '입금 확인된 금액',
    '120,000원',
    '미입금액',
    '240,000원',
    '계좌 복사하기',
    '입금했어요',
  ])
    assert.ok(html.includes(text), text);
  const pending = renderInvoice({ ...data, status: 'CONFIRM_REQUESTED' });
  assert.match(pending, /선생님이 입금을 확인하고 있어요/);
  assert.doesNotMatch(pending, /<button[^>]*>입금했어요/);
  const canceled = renderInvoice({ ...data, status: 'CANCELED' });
  assert.doesNotMatch(canceled, /계좌 복사하기|00000000000001/);
});

const { ParentTutoringGuide } = await import(
  await compile('../src/features/parent-links/ParentTutoringLink.tsx')
);
const { ParentReportScreen, ParentReportInvoiceSummary, ParentReportNextLessonSummary } =
  await import(
    await compile('../src/features/parent-links/ParentReportLink.tsx', {
      './publicModel': actual('../src/features/parent-links/publicModel.ts'),
      '@/features/report/types': actual('../src/features/report/types.ts'),
    })
  );
const noop = () => {};
test('과외 안내는 별도 교육비 링크 안내, 정규/공유 일정, 인라인 캘린더를 실제 상태에 맞게 표시한다', () => {
  const data = parseParentTutoring({
    tutoringStatus: 'ACTIVE',
    header: { studentName: '테스트 학생', teacherName: '테스트 선생님', subjects: '영어' },
    plan: null,
    info: {
      schedules: [{ dayOfWeek: 4, startTime: '19:00', endTime: '20:00' }],
      textbooks: [{ name: '테스트 교재' }],
      settlementSessionCount: 8,
      paymentTiming: 'POSTPAID',
    },
    upcoming: [
      { type: 'REGULAR', date: '2026-12-23', startTime: '18:00', category: null },
      { type: 'SHARED_EVENT', date: '2026-12-24', startTime: null, category: 'EXAM' },
    ],
    homeworkConsent: { visible: true, agreed: false },
  });
  const render = (data) =>
    renderToStaticMarkup(
      createElement(ParentTutoringGuide, { data, token: 'test', onCalendar: noop }),
    );
  const html = render(data);
  assert.match(html, /과외 안내/);
  assert.match(html, /목요일 19:00 ~ 20:00/);
  assert.match(html, /8회차 후불/);
  assert.match(html, /별도로 받은 교육비 안내 링크/);
  assert.match(html, /내 캘린더에 추가/);
  assert.match(html, /2026-12-23 18:00/);
  assert.match(html, /공유 일정/);
  assert.match(html, /2026-12-24 · 시험/);
  assert.match(html, /숙제 알림 수신 동의/);
  assert.doesNotMatch(render({ ...data, tutoringStatus: 'ENDED' }), /내 캘린더에 추가/);
});
test('학부모 리포트는 공개 데이터와 명시적 입금 상태만 표시하고 계좌/입금 CTA는 유효한 상태에서만 제공한다', () => {
  const current = {
    invoiceId: 9,
    invoiceName: '첫 8회차',
    studentName: '테스트',
    teacherName: '선생님',
    amount: 315000,
    settlementSessionCount: 8,
    paymentTiming: 'PREPAID',
    adjustmentReason: null,
    paidAmount: 0,
    balance: 315000,
    status: 'PENDING',
    confirmRequestedAt: null,
    account: { bankName: '국민', accountNumber: '00000000000001', accountHolder: '예금주' },
  };
  const report = {
    report: {
      reportId: 1,
      status: 'SENT',
      studentName: '박테스트',
      period: { startDate: '2026-09-14', endDate: '2026-09-30' },
      stats: { completedCount: 7, targetCount: 8, canceledCount: 1, homeworkRate: 88 },
      understandingLevel: 'HIGH',
      progress: [{ textbookName: 'Reading Expert 1', startLabel: '2강', endLabel: '5강' }],
    },
    comment: '공개 코멘트',
    teacherName: '테스트',
    invoice: { invoiceId: 9, amount: 315000, settlementSessionCnt: 8, paymentTiming: 'PREPAID' },
  };
  const render = (invoiceData) =>
    renderToStaticMarkup(
      createElement(ParentReportScreen, {
        data: report,
        invoiceSection: createElement(ParentReportInvoiceSummary, {
          invoice: report.invoice,
          current: invoiceData,
          state: { status: 'ready', data: invoiceData },
          notice: '',
          pending: false,
          onCopy: noop,
          onConfirm: noop,
          onRetry: noop,
        }),
        nextLessonSection: createElement(ParentReportNextLessonSummary, {
          nextLabel: '10월 2일 (금) 18:00',
          status: 'ready',
          onCalendar: noop,
          onRetry: noop,
        }),
      }),
    );
  const html = render(current);
  for (const text of [
    '학생 리포트',
    '7/8',
    '88%',
    'Reading Expert 1',
    '5강',
    '공개 코멘트',
    '315,000원',
    '계좌 복사',
    '입금했어요',
    '10월 2일 (금) 18:00',
    '일정 추가',
  ])
    assert.ok(html.includes(text), text);
  assert.doesNotMatch(html, /입금 확인된 금액/);
  const partial = render({ ...current, status: 'PARTIAL', paidAmount: 120000, balance: 195000 });
  assert.match(partial, /120,000원/);
  assert.match(partial, /195,000원/);
  const confirmed = render({ ...current, status: 'CONFIRM_REQUESTED' });
  assert.match(confirmed, /선생님께 입금 확인을 요청했어요/);
  assert.doesNotMatch(confirmed, /입금했어요/);
  const canceled = render({ ...current, status: 'CANCELED' });
  assert.doesNotMatch(canceled, /계좌 복사|00000000000001|입금했어요/);
});
