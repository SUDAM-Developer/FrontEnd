import test from 'node:test';
import assert from 'node:assert/strict';
import { monthDays, moveMonth, dateLabel } from '../src/features/schedule/dates.ts';
import { calendarFile } from '../src/features/schedule/calendarExport.ts';

test('월요일부터 시작하는 달력에서 일요일 1일과 윤년 말일을 정확히 배치한다', () => {
  const november = monthDays('2026-11');
  assert.deepEqual(november.slice(0, 6), Array(6).fill(null));
  assert.equal(november[6], '2026-11-01');
  assert.equal(november.filter(Boolean).length, 30);
  assert(monthDays('2028-02').includes('2028-02-29'));
  assert(!monthDays('2027-02').includes('2027-02-29'));
});

test('연말·연초 월 이동과 요일 표시를 현재 기기 시간대에 의존하지 않는다', () => {
  assert.equal(moveMonth('2026-12', 1), '2027-01');
  assert.equal(moveMonth('2026-01', -1), '2025-12');
  assert.equal(dateLabel('2026-10-14'), '10월 14일 (수)');
});

test('캘린더 파일은 한국 시간, 취소 상태, 텍스트 이스케이프와 자정 이후 종료를 보존한다', () => {
  const lesson = {
    sessionId: 10,
    scheduleId: 5,
    originalDate: '2026-12-31',
    date: '2026-12-31',
    tutoringId: 1,
    studentName: '학생,이름',
    subjectName: '수학;심화\n메모',
    startTime: '23:00',
    endTime: '00:30',
    status: 'CANCELED',
  };
  const content = calendarFile([lesson]);
  assert(content.includes('DTSTART;TZID=Asia/Seoul:20261231T230000'));
  assert(content.includes('DTEND;TZID=Asia/Seoul:20270101T003000'));
  assert(content.includes('STATUS:CANCELLED'));
  assert(content.includes('학생\\,이름 수학\\;심화\\n메모 수업'));
  assert(content.endsWith('END:VCALENDAR\r\n'));
});
