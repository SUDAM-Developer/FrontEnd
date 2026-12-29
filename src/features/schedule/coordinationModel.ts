/** 수신 가능 여부를 알 수 없을 때는 저장/공유 동작을 먼저 하지 않습니다.
 * 시간 변경 요청은 초대 수락 전에도 가능하므로 PENDING인 실제 링크를 차단하지 않습니다.
 */
export function coordinationBlockReasons({
  parentAccepted,
  hasRecipient,
  canChangeTime,
}: {
  /** undefined = 조회 중, null = 조회 실패/대상 불명 */
  parentAccepted: boolean | null | undefined;
  hasRecipient: boolean | null | undefined;
  canChangeTime: boolean;
}) {
  return {
    makeup:
      parentAccepted === true
        ? null
        : parentAccepted === false
          ? '학부모 수신 동의를 확인할 수 없어 보강 후보를 등록할 수 없어요'
          : parentAccepted === undefined
            ? '학부모 수신 동의를 확인하고 있어요'
            : '학부모 수신 동의를 확인하지 못했어요. 다시 열어 주세요',
    time: !canChangeTime
      ? '예정된 미기록 수업만 시간을 바꿀 수 있어요'
      : hasRecipient === true
        ? null
        : hasRecipient === false
          ? '학부모님이 초대를 수락하면 보낼 수 있어요'
          : hasRecipient === undefined
            ? '카카오톡 공유 대상을 확인하고 있어요'
            : '카카오톡 공유 대상을 확인하지 못했어요. 다시 열어 주세요',
  };
}
