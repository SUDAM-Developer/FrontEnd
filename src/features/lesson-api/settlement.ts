import type { RecordSaved, SettlementResult } from '@/apis/lessons';

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/** 정산 여부는 회차 수로 추측하지 않고 저장 응답의 확정 결과만 사용합니다. */
export function settlementCompletion(
  settlement: SettlementResult,
  recognized: number,
  target: number,
) {
  if (
    !Number.isSafeInteger(recognized) ||
    recognized < 0 ||
    !positive(target) ||
    !settlement ||
    typeof settlement.settled !== 'boolean'
  )
    throw new Error('정산 회차 결과를 확인할 수 없어요.');
  if (!settlement.settled) return { reportReady: false, reportId: null };
  if (recognized < target || !positive(settlement.reportId) || !positive(settlement.invoiceId))
    throw new Error('정산 리포트와 교육비 안내 생성 결과를 확인할 수 없어요.');
  return { reportReady: true, reportId: settlement.reportId };
}

export function recordCompletion(result: RecordSaved) {
  if (!result || !positive(result.sessionId) || !positive(result.noInCycle) || !result.cycle)
    throw new Error('기록 결과를 확인할 수 없어요.');
  const settlement = settlementCompletion(
    result.settlement,
    result.cycle.recognizedCount,
    result.cycle.settlementSessionCount,
  );
  return {
    reportId: settlement.reportId,
    completion: {
      sessionNumber: result.noInCycle,
      completedCount: result.cycle.recognizedCount,
      totalCount: result.cycle.settlementSessionCount,
      reportReady: settlement.reportReady,
    },
  };
}
