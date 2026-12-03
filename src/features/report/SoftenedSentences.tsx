import { Fragment, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { detail as s } from './styles';
import type { ReportDetail } from './types';
import arrowDownImage from '../../../assets/images/arrow_down_24.svg';
import arrowUpImage from '../../../assets/images/arrow_up_24.svg';
import lockImage from '../../../assets/images/lock.svg';

/** 선생님 메모와 AI가 부드럽게 바꾼 문장을 펼쳐 보는 영역 */
export function SoftenedSentences({
  sentences,
}: {
  sentences: ReportDetail['comment']['softened'];
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.accordion}>
      <Pressable
        role="button"
        aria-expanded={open}
        onPress={() => setOpen((value) => !value)}
        style={s.accordionHeader}
      >
        <Text style={s.accordionTitle}>AI가 부드럽게 만든 문장 {open ? '접기' : '보기'}</Text>
        <Image source={open ? arrowUpImage : arrowDownImage} style={s.icon} aria-hidden />
      </Pressable>
      {open && (
        <View style={s.accordionBody}>
          {sentences.map((sentence, i) => (
            <Fragment key={i}>
              {i > 0 && <View style={s.divider} />}
              <View style={s.accordionBlock}>
                <View style={s.memoHeader}>
                  <Text style={s.accordionLabel}>선생님 기록 메모</Text>
                  <View style={s.privateTag}>
                    <Image source={lockImage} style={s.privateIcon} aria-hidden />
                    <Text style={s.privateText}>학부모 비공개</Text>
                  </View>
                </View>
                <Text style={s.memoText}>{sentence.original}</Text>
              </View>
              <View style={s.divider} />
              <View style={s.accordionBlock}>
                <Text style={s.accordionLabel}>초안 문장</Text>
                <Text style={s.softenedText}>{sentence.softened}</Text>
              </View>
            </Fragment>
          ))}
        </View>
      )}
    </View>
  );
}
