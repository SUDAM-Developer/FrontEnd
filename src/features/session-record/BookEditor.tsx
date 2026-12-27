import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Chip } from '@/components/Chip';
import { TextInput } from '@/components/TextInput';
import { r } from './recordStyles';
import { s } from './styles';
import type { Textbook } from './types';
const units = ['Unit', '단원', '페이지', '회', '직접'] as const;
type Props = {
  number: number;
  disabled: boolean;
  /** 등록한 교재가 없으면 닫을 곳이 없으므로 취소를 숨깁니다. */
  cancellable: boolean;
  /** true면 시작 진도를 숫자로만 받습니다. (T-05 는 서버가 숫자만 받습니다) */
  numericStart?: boolean;
  style?: StyleProp<ViewStyle>;
  onRegister: (book: Omit<Textbook, 'id'>) => void;
  onCancel: () => void;
};
export function BookEditor({
  number,
  disabled,
  cancellable,
  numericStart = false,
  style,
  onRegister,
  onCancel,
}: Props) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<string>('');
  const [customUnit, setCustomUnit] = useState('');
  const [start, setStart] = useState('');
  const [error, setError] = useState(false);
  const unitName = unit === '직접' ? customUnit.trim() : unit;
  function register() {
    if (disabled) return;
    if (
      !name.trim() ||
      !unitName ||
      (numericStart && start !== '' && (!/^\d+$/.test(start) || Number(start) > 2147483647))
    ) {
      setError(true);
      return;
    }
    onRegister({
      name: name.trim(),
      unit: unitName,
      previousProgress: start.trim() || undefined,
      suggestions: [],
    });
  }
  const required = <Text style={r.required}>*</Text>;
  return (
    <View style={[r.editor, style]}>
      <View style={r.editorHeader}>
        <Text style={r.editorTitle}>교재 {number}</Text>
        <View style={r.editorActions}>
          {cancellable && (
            <Pressable
              role="button"
              accessibilityLabel="교재 추가 취소"
              disabled={disabled}
              onPress={onCancel}
              style={r.editorAction}
            >
              <Text style={r.cancel}>취소</Text>
            </Pressable>
          )}
          <Pressable
            role="button"
            accessibilityLabel="교재 등록하기"
            disabled={disabled}
            onPress={register}
            style={r.editorAction}
          >
            <Text style={r.register}>등록하기</Text>
          </Pressable>
        </View>
      </View>
      <View style={r.divider} />
      <View style={r.editorBody}>
        <View>
          <Text style={r.label}>교재명{required}</Text>
          <TextInput
            accessibilityLabel="교재명"
            value={name}
            onChangeText={setName}
            editable={!disabled}
            maxLength={20}
            placeholder="예: 수능특강"
            large
          />
        </View>
        <View style={r.unitGroup}>
          <Text style={[r.label, r.unitLabel]}>진도 단위{required}</Text>
          <View style={r.unitChips}>
            {units.map((v) => (
              <View key={v} style={(v === 'Unit' || v === '회') && r.narrowChip}>
                <Chip
                  label={v}
                  muted
                  fill
                  selected={unit === v}
                  disabled={disabled}
                  onPress={() => setUnit(v)}
                />
              </View>
            ))}
          </View>
          {unit === '직접' && (
            <TextInput
              accessibilityLabel="진도 단위 직접 입력"
              value={customUnit}
              onChangeText={setCustomUnit}
              editable={!disabled}
              maxLength={5}
              placeholder="예: "
              large
            />
          )}
        </View>
        <View>
          <Text style={r.label}>시작 진도</Text>
          <TextInput
            accessibilityLabel="시작 진도"
            value={start}
            onChangeText={(v) => setStart(numericStart ? v.replace(/[^0-9]/g, '') : v)}
            keyboardType={numericStart ? 'number-pad' : 'default'}
            editable={!disabled}
            maxLength={numericStart ? 10 : 60}
            placeholder={numericStart ? '시작 진도를 숫자로 입력해주세요' : '예: 워크북 42~45p'}
            large
          />
        </View>
        {error && (
          <Text role="alert" style={s.warning}>
            교재명·진도 단위와 시작 진도를 확인해 주세요.
          </Text>
        )}
      </View>
    </View>
  );
}
