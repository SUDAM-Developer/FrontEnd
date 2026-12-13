import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { ReportCard } from './ReportCard';
import { ReportEmpty } from './ReportEmpty';
import { ReportFilterTabs } from './ReportFilterTabs';
import { ReportSkeleton } from './ReportSkeleton';
import { s } from './styles';
import type { ReportFilter, ReportItem, ReportState } from './types';

function ReportSections({ reports, filter }: { reports: ReportItem[]; filter: ReportFilter }) {
  if (reports.length === 0) return <ReportEmpty filter="all" />;
  // 발송 예약·발송 실패도 아직 학부모에게 보내지 않은 리포트입니다.
  const sections = [
    {
      key: 'unsent',
      title: '발송 전 건',
      items: reports.filter((report) => report.status !== 'sent'),
    },
    {
      key: 'sent',
      title: '발송 완료된 건',
      items: reports.filter((report) => report.status === 'sent'),
    },
  ].filter(({ key, items }) => items.length > 0 && (filter === 'all' || filter === key));
  if (sections.length === 0) return <ReportEmpty filter={filter} />;
  return (
    <View style={s.sections}>
      {sections.map((section) => (
        <View key={section.key} style={s.section}>
          <Text role="heading" style={s.sectionTitle}>
            {section.title}
          </Text>
          <View style={s.list}>
            {section.items.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onPress={() => router.push({ pathname: '/report/[id]', params: { id: report.id } })}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

export function ReportScreen({ state, onRetry }: { state: ReportState; onRetry?: () => void }) {
  const [filter, setFilter] = useState<ReportFilter>('all');
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.header}>
          <Text role="heading" style={s.title}>
            리포트
          </Text>
        </View>
        <View style={s.divider} />
        <ScrollView style={s.scroll} contentContainerStyle={s.content}>
          <ReportFilterTabs value={filter} onChange={setFilter} />
          {state.status === 'loading' ? (
            <ReportSkeleton />
          ) : state.status === 'ready' ? (
            <ReportSections reports={state.data.reports} filter={filter} />
          ) : (
            <View style={s.error}>
              <Text role="alert" style={s.errorText}>
                {state.status === 'error'
                  ? state.message
                  : '리포트를 준비 중이에요. 연동 후 정산 리포트를 확인할 수 있어요.'}
              </Text>
              {state.status === 'error' && onRetry && (
                <ActionButton label="다시 시도" onPress={onRetry} />
              )}
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
