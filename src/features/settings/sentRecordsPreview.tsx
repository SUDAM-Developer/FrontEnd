import { useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import type { Resource } from '@/hooks/useApiResource';
import { SentRecordsScreen } from './SentRecordsScreen';
import { sentRecordTabs } from './sentRecords';
import type { SentRecord } from './sentRecords';

function sampleRecords(): SentRecord[] {
  const today = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const report = '정산 리포트 · 교육비 안내';
  const records: Omit<SentRecord, 'recipient'>[] = [
    { id: '1', title: '보강 후보', channel: 'kakao', status: 'sent', at: `${today}T19:31:00` },
    { id: '2', title: '수업 시간 변경', channel: 'link', status: 'sent', at: `${today}T19:52:00` },
    {
      id: '3',
      title: '일정 공유 · 상담',
      channel: 'link',
      status: 'sent',
      at: `${today}T19:40:00`,
    },
    { id: '4', title: report, channel: 'kakao', status: 'viewed', at: '2026-09-30T19:52:00' },
    { id: '5', title: report, channel: 'link', status: 'scheduled', at: `${today}T19:52:00` },
    { id: '6', title: report, channel: 'link', status: 'unsent', at: `${today}T19:52:00` },
  ];
  return records.map((record) => ({ ...record, recipient: '윤서아 어머님' }));
}

/** 시안 확인용 발송 기록입니다. 실제 기록을 조회하지 않습니다. */
export function SentRecordsPreview() {
  const router = useRouter();
  const { state, tab } = useLocalSearchParams<{ state?: string; tab?: string }>();
  const [retried, setRetried] = useState(false);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  let records: Resource<SentRecord[]> = {
    status: 'ready',
    data: state === 'empty' ? [] : sampleRecords(),
  };
  if (state === 'loading') records = { status: 'loading' };
  if (state === 'error' && !retried)
    records = { status: 'error', message: '연결이 불안정해요. 다시 시도해 주세요.' };
  return (
    <SentRecordsScreen
      availableStatuses={sentRecordTabs.map((item) => item.status)}
      records={records}
      initialStatus={sentRecordTabs.find((item) => item.status === tab)?.status}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/dev/settings');
      }}
      onRetry={() => setRetried(true)}
    />
  );
}
