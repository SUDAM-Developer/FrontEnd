/** 네이티브 클립보드 연결 전에는 지원하지 않는 동작을 성공으로 표시하지 않습니다. */
export async function copyText(_value: string): Promise<void> {
  void _value;
  throw new Error('계좌 복사는 웹에서 이용해 주세요.');
}
