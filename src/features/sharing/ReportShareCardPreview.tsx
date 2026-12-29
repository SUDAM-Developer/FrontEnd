import { KakaoFeedCardPreview } from './KakaoFeedCardPreview';
import { reportCardDetails, type ReportShareSummary } from './message';

export function ReportShareCardPreview({
  summary,
  buttonLabel,
}: {
  summary: ReportShareSummary;
  buttonLabel: string | null;
}) {
  const { header, body, items, sum } = reportCardDetails(summary);
  return (
    <KakaoFeedCardPreview
      thumbnail="report"
      header={header}
      title={body}
      items={items}
      sum={sum}
      buttonLabel={buttonLabel}
      testID="report-kakao-preview"
    />
  );
}
