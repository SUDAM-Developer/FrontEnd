import { Toast } from '@/components/Toast';

/** 계획을 고친 뒤 하단 버튼 바로 위에 보여 줍니다. */
export function PlanSavedToast({ onHide }: { onHide: () => void }) {
  return (
    <Toast
      message="계획을 고쳤어요 · 학부모님 계획서에 수정 표시가 보여요"
      onHide={onHide}
      style={{ bottom: '100%' }}
    />
  );
}
