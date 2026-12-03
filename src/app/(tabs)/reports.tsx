import { Tabs } from 'expo-router';
import { ReportScreen } from '@/features/report/ReportScreen';
import { loadReports } from '@/features/report/apiData';
import { useApiResource } from '@/hooks/useApiResource';
import { useLocalSent } from '@/features/report/LocalSentProvider';
export default function Screen() {
  const { state, retry } = useApiResource(loadReports);
  const { sentAt } = useLocalSent();
  // 카카오톡 공유 준비 전: 화면에서만 발송 완료로 처리한 리포트를 목록에 반영합니다.
  const shown =
    state.status === 'ready'
      ? {
          ...state,
          data: {
            ...state.data,
            reports: state.data.reports.map((report) =>
              report.id in sentAt ? { ...report, status: 'sent' as const } : report,
            ),
          },
        }
      : state;
  return (
    <>
      <Tabs.Screen options={{ headerShown: false }} />
      <ReportScreen state={shown} onRetry={retry} />
    </>
  );
}
