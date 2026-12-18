import { Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { s, tagTones } from './styles';
import type { DraftStatus, Student, StudentDraft } from './types';

function StatusTag({ label, tone }: { label: string; tone: keyof typeof tagTones }) {
  return (
    <View style={[s.tag, { backgroundColor: tagTones[tone].background }]}>
      <Text style={[s.tagText, { color: tagTones[tone].text }]}>{label}</Text>
    </View>
  );
}

function StudentName({ name, description }: { name: string; description?: string }) {
  return (
    <View style={s.nameRow}>
      <Text style={s.name}>{name}</Text>
      {description ? <Text style={s.description}>{description}</Text> : null}
    </View>
  );
}

const draftMessages: Record<DraftStatus, string> = {
  paymentRequired: '구독 입금 확인 후 이어서 만들 수 있어요',
  pending: '구독 입금 확인중이에요. 확인되면 이어서 만들 수 있어요',
  approved: '구독이 시작됐어요. 이어서 초대까지 마무리해요',
  rejected: '구독 입금을 확인하지 못했어요',
};

/** 구독 입금을 확인하는 동안 저장해 둔 과외 카드 */
export function DraftCard({ draft, onContinue }: { draft: StudentDraft; onContinue: () => void }) {
  return (
    <View style={[s.card, s.draftCard]}>
      <View style={s.cardHeader}>
        <View style={s.cardInfo}>
          <StudentName name={draft.studentName} description={draft.description} />
        </View>
        {draft.status === 'pending' && <StatusTag label="승인 대기" tone="warning" />}
        {draft.status === 'approved' && <StatusTag label="승인 완료" tone="success" />}
      </View>
      <View style={s.message}>
        <Text style={s.messageText}>{draftMessages[draft.status]}</Text>
      </View>
      {
        <ActionButton
          label={draft.status === 'approved' ? '이어서 만들기' : '저장한 과외 확인'}
          size="M"
          fullWidth
          onPress={onContinue}
        />
      }
    </View>
  );
}

/** 수업 중인 학생 카드 */
export function StudentCard({
  student,
  onInvite,
  onOpen,
}: {
  student: Student;
  onInvite?: () => void;
  onOpen?: () => void;
}) {
  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <View style={s.cardInfo}>
          <StudentName name={student.name} description={student.description} />
          <View style={s.lessons}>
            {student.schedules.map((line) => (
              <Text key={line} style={s.lessonText}>
                {line}
              </Text>
            ))}
            <Text style={s.lessonText}>
              <Text style={s.completed}>{student.completedSessions}/</Text>
              {student.totalSessions}회차
            </Text>
          </View>
        </View>
        {/* TODO: 동의 대기 태그는 시안이 없어 승인 대기 태그의 색을 사용했습니다. */}
        {student.parentAccepted ? (
          <StatusTag label="수신 동의함" tone="neutral" />
        ) : (
          <StatusTag label="동의 대기" tone="warning" />
        )}
      </View>
      {(onOpen || onInvite) && (
        <View style={s.cardActions}>
          {onOpen && (
            <ActionButton
              label="학생 상세 보기"
              size="M"
              fullWidth
              variant="secondary"
              onPress={onOpen}
            />
          )}
          {onInvite && (
            <ActionButton
              label={student.parentAccepted ? '초대 다시 보내기' : '학부모 초대 보내기'}
              size="M"
              fullWidth
              variant="secondary"
              onPress={onInvite}
            />
          )}
        </View>
      )}
    </View>
  );
}
