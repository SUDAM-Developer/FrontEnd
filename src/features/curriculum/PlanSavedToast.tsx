import { Toast } from '@/components/Toast';
import { padding } from '@/styles/measurement';

/** 계획을 고친 뒤 하단 버튼 바로 위에 보여 줍니다. */
export function PlanSavedToast({ linked, onHide }: { linked: boolean; onHide: () => void }) {
  return (
    <Toast
      message={
        linked ? '계획을 고쳤어요 · 학부모님 계획서에 수정 표시가 보여요' : '계획을 고쳤어요'
      }
      onHide={onHide}
      // 시안은 버튼과 12 떨어져 있어, 버튼 영역의 위 여백(20)과 겹치게 내립니다.
      style={{ bottom: '100%', marginBottom: -padding[8] }}
    />
  );
}
