import { useCallback } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApiResource } from '@/hooks/useApiResource';
import { getParentReport } from '@/apis/parentReport';
import { ParentLinkState } from '@/features/parent-links/ParentLinkState';
import { invoiceFee } from '@/features/report/apiData';
export default function ParentReportLink() {
  const { token = '', reportId = '' } = useLocalSearchParams<{ token: string; reportId: string }>();
  const { state, retry } = useApiResource(
    useCallback((signal) => getParentReport(token, reportId, signal), [token, reportId]),
  );
  if (state.status !== 'ready')
    return (
      <SafeAreaView style={{ flex: 1 }}>
        {state.status === 'loading' ? (
          <Text>리포트를 불러오는 중이에요</Text>
        ) : (
          <ParentLinkState message={state.message} onRetry={retry} />
        )}
      </SafeAreaView>
    );
  const { report, comment, invoice, teacherName } = state.data;
  const fee = invoiceFee(invoice);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: 390,
          alignSelf: 'center',
          padding: 24,
          gap: 20,
        }}
      >
        <Text role="heading" style={{ fontSize: 22, fontWeight: '700' }}>
          {report.studentName} 학생 정산 리포트
        </Text>
        <Text>
          {teacherName} 선생님 · {report.period.startDate} ~ {report.period.endDate}
        </Text>
        <View style={{ gap: 12, backgroundColor: '#F8F9FC', padding: 16, borderRadius: 12 }}>
          <Text>
            수업 {report.stats.completedCount}/{report.stats.targetCount}회
          </Text>
          <Text>휴강 {report.stats.canceledCount}회</Text>
          <Text>
            숙제 수행률 {report.stats.homeworkRate === null ? '-' : `${report.stats.homeworkRate}%`}
          </Text>
          <Text>
            이해도{' '}
            {report.understandingLevel
              ? ({ HIGH: '상', MEDIUM: '중', LOW: '하' } as const)[report.understandingLevel]
              : '-'}
          </Text>
        </View>
        <Text role="heading" style={{ fontSize: 18, fontWeight: '700' }}>
          교재 진도
        </Text>
        {report.progress.map((v, i) => (
          <View key={i} style={{ gap: 8 }}>
            <Text style={{ fontWeight: '700' }}>{v.textbookName}</Text>
            <Text>
              {v.startLabel} ~ {v.endLabel}
            </Text>
          </View>
        ))}
        <Text role="heading" style={{ fontSize: 18, fontWeight: '700' }}>
          선생님 코멘트
        </Text>
        <Text selectable>{comment}</Text>
        <Text role="heading" style={{ fontSize: 18, fontWeight: '700' }}>
          교육비 안내
        </Text>
        <Text>
          {fee.countedSessions}회 × {fee.unitPrice.toLocaleString('ko-KR')}원
        </Text>
        <Text>{fee.total.toLocaleString('ko-KR')}원</Text>
        <Text>{fee.account}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
