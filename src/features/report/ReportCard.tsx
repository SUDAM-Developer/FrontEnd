import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { s } from './styles';
import { formatPeriod, formatReadAt, reportStatusLabel } from './types';
import type { ReportItem, ReportStatus } from './types';
import sentIcon from '../../../assets/images/report-sent-gray.svg';

/** 리포트 상태 태그 (목록·상세 공용) */
export function ReportStatusTag({ status }: { status: ReportStatus }) {
  const sent = status === 'sent';
  return (
    <View style={[s.statusTag, sent ? s.statusSent : s.statusUnsent]}>
      {sent && <Image source={sentIcon} style={s.statusIcon} aria-hidden />}
      <Text style={[s.statusText, sent ? s.statusTextSent : s.statusTextUnsent]}>
        {reportStatusLabel[status]}
      </Text>
    </View>
  );
}

export function ReportCard({ report, onPress }: { report: ReportItem; onPress?: () => void }) {
  const period =
    report.periodStart && report.periodEnd
      ? formatPeriod(report.periodStart, report.periodEnd)
      : undefined;
  const readAt =
    report.status === 'sent' && report.parentReadAt
      ? `학부모 ${formatReadAt(report.parentReadAt)} 읽음`
      : undefined;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      role={onPress ? 'button' : undefined}
      accessibilityLabel={[
        report.studentName,
        report.settlementMonth,
        period,
        reportStatusLabel[report.status],
        readAt,
      ]
        .filter(Boolean)
        .join(', ')}
      style={s.card}
    >
      <View style={s.cardHeader}>
        <View style={s.cardInfo}>
          <Text style={s.student}>{report.studentName}</Text>
          <View style={s.period}>
            <Text style={s.periodText}>{report.settlementMonth}</Text>
            {period && <Text style={s.periodText}>{period}</Text>}
          </View>
        </View>
        <ReportStatusTag status={report.status} />
      </View>
      {readAt && (
        <View style={s.readInfo}>
          <Text style={s.readText}>{readAt}</Text>
        </View>
      )}
    </Pressable>
  );
}
