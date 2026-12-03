import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { s } from './styles';
import { formatPeriod, formatReadAt, reportStatusLabel } from './types';
import type { ReportItem, ReportStatus } from './types';
import createdIcon from '../../../assets/images/report-created.svg';
import sentIcon from '../../../assets/images/report-sent.svg';
import sentGrayIcon from '../../../assets/images/report-sent-gray.svg';

/** 상세(T-14) 상태 태그 */
export function ReportStatusTag({
  status,
  style,
}: {
  status: ReportStatus;
  style?: StyleProp<ViewStyle>;
}) {
  const created = status !== 'sent';
  return (
    <View style={[s.statusTag, created ? s.statusCreated : s.statusSent, style]}>
      <Image source={created ? createdIcon : sentIcon} style={s.statusIcon} aria-hidden />
      <Text style={[s.statusText, created ? s.statusTextCreated : s.statusTextSent]}>
        {reportStatusLabel[status]}
      </Text>
    </View>
  );
}

/** 목록(T-13)에서는 생성됨을 "발송 전"으로 보여 줍니다. */
const listStatusLabel = { ...reportStatusLabel, created: '발송 전' };

/** 목록(T-13) 상태 태그 */
function ReportListTag({ status }: { status: ReportStatus }) {
  const sent = status === 'sent';
  return (
    <View style={[s.listTag, sent ? s.listTagSent : s.listTagUnsent]}>
      {sent && <Image source={sentGrayIcon} style={s.statusIcon} aria-hidden />}
      <Text style={[s.statusText, sent ? s.listTagTextSent : s.listTagTextUnsent]}>
        {listStatusLabel[status]}
      </Text>
    </View>
  );
}

export function ReportCard({ report, onPress }: { report: ReportItem; onPress?: () => void }) {
  const period = formatPeriod(report.periodStart, report.periodEnd);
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
        listStatusLabel[report.status],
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
            <Text style={s.periodText}>{period}</Text>
          </View>
        </View>
        <ReportListTag status={report.status} />
      </View>
      {readAt && (
        <View style={s.readInfo}>
          <Text style={s.readText}>{readAt}</Text>
        </View>
      )}
    </Pressable>
  );
}
