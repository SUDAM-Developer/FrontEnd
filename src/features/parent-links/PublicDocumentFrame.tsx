import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppGraphic } from '@/components/AppGraphic';
import type { AppGraphicName } from '@/components/AppGraphic';
import { semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';

/** 공유 링크 화면: 운영체제 상태바와 브라우저 주소창은 실제 기기에 맡깁니다. */
export function PublicDocumentFrame({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.phone}>
        <ScrollView contentContainerStyle={s.content}>
          <View style={s.header}>
            <Text role="heading" style={s.headerTitle}>
              {title}
            </Text>
          </View>
          <View style={s.headerSpace} />
          <PublicDivider />
          {children}
          <View style={s.footer}>{footer}</View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
export function PublicDivider() {
  return <View style={s.band} />;
}
export function PublicDocumentHero({
  graphic,
  title,
  details,
}: {
  graphic: AppGraphicName;
  title: string;
  details: string[];
}) {
  return (
    <View style={s.hero}>
      <AppGraphic name={graphic} size={114} />
      <View style={s.heroDetails}>
        <Text role="heading" style={s.heroTitle}>
          {title}
        </Text>
        {details.map((detail, index) => (
          <Text key={index} style={s.heroDetail}>
            {detail}
          </Text>
        ))}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 440 },
  content: { flexGrow: 1 },
  header: { minHeight: 50, paddingHorizontal: 24, paddingVertical: 12, justifyContent: 'center' },
  headerTitle: { ...typography.heading[1].bold, color: semantic.text.default.strong },
  headerSpace: { height: 12 },
  band: { height: 12, backgroundColor: semantic.surface.default },
  hero: { alignItems: 'center', paddingTop: 16, paddingHorizontal: 24 },
  heroDetails: { gap: 8, alignItems: 'center', width: '100%' },
  heroTitle: {
    ...typography.heading[1].bold,
    color: semantic.text.default.neutral,
    textAlign: 'center',
  },
  heroDetail: {
    ...typography.body[4].medium,
    color: semantic.text.default.weak,
    textAlign: 'center',
  },
  footer: { marginTop: 'auto', paddingHorizontal: 24, paddingTop: 20, paddingBottom: 52, gap: 8 },
});
