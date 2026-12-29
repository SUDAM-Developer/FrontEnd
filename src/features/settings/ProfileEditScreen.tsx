import { apiFieldError } from '@/apis/client';
import { apiMessage } from '@/hooks/useApiResource';
import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomDim } from '@/components/BottomDim';
import { ActionButton } from '@/components/ActionButton';
import { Chip } from '@/components/Chip';
import { FieldLabel } from '@/components/FormFields';
import { TextInput } from '@/components/TextInput';
import {
  isValidOtherSubject,
  isValidProfileName,
  profileNameError,
  joinSubjects,
  profileSubjects,
  splitSubjects,
} from '@/features/profile/profile';
import type { ProfileValue, SaveProfile } from '@/features/profile/profile';
import { semantic } from '@/styles/colors';
import { gap, grid, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import arrowBackImage from '../../../assets/images/arrow_back.svg';

type ProfileEditScreenProps = {
  initialProfile: ProfileValue;
  onBack: () => void;
  onSave: SaveProfile;
  /** 저장에 성공한 뒤 호출합니다. */
  onSaved: (profile: ProfileValue) => void;
};

/** T-38 내 정보 관리 */
export function ProfileEditScreen({
  initialProfile,
  onBack,
  onSave,
  onSaved,
}: ProfileEditScreenProps) {
  const insets = useSafeAreaInsets();
  const [initialSubjects] = useState(() => splitSubjects(initialProfile.subjects));
  const [name, setName] = useState(initialProfile.name);
  const [chips, setChips] = useState(initialSubjects.chips);
  const [other, setOther] = useState(initialSubjects.other);
  const [nameTouched, setNameTouched] = useState(false);
  const [otherTouched, setOtherTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [serverNameError, setServerNameError] = useState<string>();
  const [serverSubjectError, setServerSubjectError] = useState<string>();
  const controller = useRef<AbortController | null>(null);

  const trimmedName = name.trim();
  const validName = isValidProfileName(name);
  const otherSelected = chips.includes('기타');
  const validOther = !otherSelected || isValidOtherSubject(other);
  // 너무 긴 값은 바로, 모자란 값은 입력을 마친 뒤에 알립니다.
  const nameError = !validName && (nameTouched || trimmedName.length > 10);
  const otherError = !validOther && (otherTouched || other.trim().length > 20);

  useEffect(() => () => controller.current?.abort(), []);

  async function save() {
    if (controller.current) return;
    if (!validName || !validOther || chips.length === 0) {
      setNameTouched(true);
      setOtherTouched(true);
      return;
    }
    Keyboard.dismiss();
    const request = new AbortController();
    controller.current = request;
    const profile = { name: trimmedName, subjects: joinSubjects(chips, other) };
    setSaving(true);
    setFailed(false);
    setServerNameError(undefined);
    setServerSubjectError(undefined);
    try {
      await onSave(profile, request.signal);
      if (!request.signal.aborted) onSaved(profile);
    } catch (error) {
      if (!request.signal.aborted) {
        const nameMessage = apiFieldError(error, 'name');
        const subjectMessage = apiFieldError(error, 'subjectOther');
        setServerNameError(nameMessage);
        setServerSubjectError(subjectMessage);
        setSaveMessage(apiMessage(error));
        setFailed(!nameMessage && !subjectMessage);
      }
    } finally {
      controller.current = null;
      setSaving(false);
    }
  }

  function toggle(subject: string) {
    setFailed(false);
    if (subject === '기타') {
      setOtherTouched(false);
      setServerSubjectError(undefined);
    }
    setChips((current) =>
      current.includes(subject)
        ? current.filter((item) => item !== subject)
        : [...current, subject],
    );
  }

  return (
    <SafeAreaView style={s.page}>
      <KeyboardAvoidingView
        style={s.phone}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.header}>
          <Pressable
            role="button"
            accessibilityLabel="뒤로 가기"
            hitSlop={10}
            disabled={saving}
            onPress={onBack}
            style={s.headerSide}
          >
            <Image source={arrowBackImage} style={s.headerSide} accessible={false} />
          </Pressable>
          <Text role="heading" style={s.headerTitle}>
            내 정보 관리
          </Text>
          <View style={s.headerSide} />
        </View>
        <ScrollView
          style={s.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={s.nameSection}>
            <View style={s.field}>
              <View style={s.nameLabel}>
                <FieldLabel label="이름" required={false} />
              </View>
              <TextInput
                inset
                accessibilityLabel="이름"
                value={name}
                placeholder="2~10자 이내"
                editable={!saving}
                autoComplete="name"
                returnKeyType="done"
                onChangeText={(value) => {
                  setName(value);
                  setServerNameError(undefined);
                  setFailed(false);
                }}
                onBlur={() => setNameTouched(true)}
                helperText={
                  trimmedName ? `학부모님 화면에 ‘${trimmedName} 선생님’으로 보여요` : ' '
                }
                errorMessage={serverNameError ?? (nameError ? profileNameError(name) : undefined)}
              />
            </View>
            <View style={s.notice}>
              <Text style={s.noticeText}>
                바꾼 이름은 이후에 보내는 카톡 카드부터 적용돼요. 이미 보낸 리포트는 그대로예요.
              </Text>
            </View>
          </View>
          <View style={s.divider} />
          <View style={s.subjectSection}>
            <View style={s.field}>
              <View style={s.subjectLabel}>
                <FieldLabel label="가르치는 과목" hint="(복수 선택 가능)" required={false} />
              </View>
              <View role="group" accessibilityLabel="가르치는 과목" style={s.chips}>
                {profileSubjects.map((subject) => (
                  <Chip
                    key={subject}
                    label={subject}
                    muted
                    disabled={saving}
                    selected={chips.includes(subject)}
                    onPress={() => toggle(subject)}
                  />
                ))}
              </View>
            </View>
            {otherSelected && (
              <TextInput
                inset
                accessibilityLabel="기타 과목"
                value={other}
                placeholder="텍스트를 입력해주세요"
                editable={!saving}
                returnKeyType="done"
                onChangeText={(value) => {
                  setOther(value);
                  setServerSubjectError(undefined);
                  setFailed(false);
                }}
                onBlur={() => setOtherTouched(true)}
                errorMessage={
                  serverSubjectError ?? (otherError ? '1~20자로 입력해 주세요' : undefined)
                }
              />
            )}
          </View>
        </ScrollView>
        {/* 시안의 버튼은 화면 맨 아래에서 56 떨어져 있습니다. */}
        <View style={[s.footer, { paddingBottom: Math.max(56 - insets.bottom, padding[20]) }]}>
          <BottomDim />
          {failed && (
            <Text role="alert" style={s.error}>
              {saveMessage || '저장하지 못했어요. 다시 시도해 주세요.'}
            </Text>
          )}
          <ActionButton
            label="저장하기"
            // 기타를 막 골라 입력칸이 빈 상태에서는 시안처럼 켜 두고, 누르면 오류를 알립니다.
            disabled={!validName || otherError || chips.length === 0}
            loading={saving}
            onPress={() => void save()}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 440 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: grid.margin,
    paddingVertical: padding[12],
  },
  headerSide: { width: 24, height: 24 },
  headerTitle: { ...typography.body[1].bold, color: semantic.text.default.strong },
  scroll: { flex: 1 },
  nameSection: {
    paddingHorizontal: grid.margin,
    paddingTop: padding[12],
    paddingBottom: padding[20],
    gap: gap[12],
  },
  field: { gap: gap[8] },
  nameLabel: { paddingHorizontal: padding[8] },
  notice: {
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.focused,
  },
  noticeText: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: semantic.text.brand.assistive,
  },
  divider: { height: 16, backgroundColor: semantic.surface.default },
  subjectSection: {
    paddingHorizontal: grid.margin,
    paddingVertical: padding[20],
    gap: gap[12],
  },
  subjectLabel: { paddingHorizontal: padding[4] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: gap[8] },
  footer: { paddingHorizontal: grid.margin, paddingTop: padding[20], gap: gap[8] },
  error: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: semantic.text.feedback.alert,
    textAlign: 'center',
  },
});
