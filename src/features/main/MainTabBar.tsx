import { usePreparation } from '@/features/home/PreparationProvider';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import homeIcon from '../../../assets/images/navigation/home.svg';
import homeActiveIcon from '../../../assets/images/navigation/home-active.svg';
import scheduleIcon from '../../../assets/images/navigation/schedule.svg';
import scheduleActiveIcon from '../../../assets/images/navigation/schedule-active.svg';
import studentsIcon from '../../../assets/images/navigation/students.svg';
import studentsActiveIcon from '../../../assets/images/navigation/students-active.svg';
import reportsIcon from '../../../assets/images/navigation/reports.svg';
import reportsActiveIcon from '../../../assets/images/navigation/reports-active.svg';
import incomeIcon from '../../../assets/images/navigation/income.svg';
import incomeActiveIcon from '../../../assets/images/navigation/income-active.svg';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { primitive, semantic } from '@/styles/colors';
import { gap, padding } from '@/styles/measurement';
import { fontSize, fontWeight, letterSpacing, lineHeight } from '@/styles/typography';

// 아이콘 프레임(여백 포함) 크기
const ICON_SIZE = 32;
const icons: Record<string, { inactive: number; active: number }> = {
  home: { inactive: homeIcon, active: homeActiveIcon },
  schedule: { inactive: scheduleIcon, active: scheduleActiveIcon },
  students: { inactive: studentsIcon, active: studentsActiveIcon },
  reports: { inactive: reportsIcon, active: reportsActiveIcon },
  income: { inactive: incomeIcon, active: incomeActiveIcon },
};

export const mainNavigationItems = [
  { id: 'home', label: '홈' },
  { id: 'schedule', label: '일정' },
  { id: 'students', label: '학생' },
  { id: 'reports', label: '리포트' },
  { id: 'income', label: '수입' },
];
export function MainNavigation({
  items = mainNavigationItems,
  active = 'home',
  bottomInset = 0,
  preparationLocked = false,
  navigationPending = false,
  onSelect,
  onLockedPress,
}: {
  items?: { id: string; label: string }[];
  active?: string;
  bottomInset?: number;
  preparationLocked?: boolean;
  navigationPending?: boolean;
  onSelect: (id: string) => void;
  onLockedPress?: () => void;
}) {
  return (
    <View
      nativeID="sudam-main-navigation"
      role="tablist"
      style={[s.bar, Platform.OS !== 'web' && { paddingBottom: Math.max(padding[8], bottomInset) }]}
    >
      {items.map((item) => {
        const focused = item.id === active;
        const locked = preparationLocked && item.id !== 'home';
        const icon = icons[item.id];
        return (
          <Pressable
            key={item.id}
            role="tab"
            disabled={navigationPending && item.id !== 'home'}
            aria-selected={focused}
            accessibilityLabel={locked ? `${item.label}, 첫 과외를 만들면 열려요` : item.label}
            onPress={() => (locked ? onLockedPress?.() : onSelect(item.id))}
            style={[s.item, locked && { opacity: 0.3 }]}
          >
            {icon ? (
              <Image
                source={focused ? icon.active : icon.inactive}
                style={s.icon}
                contentFit="contain"
                loading="eager"
                accessible={false}
              />
            ) : (
              <View style={s.icon} />
            )}
            <Text style={[s.label, focused ? s.labelActive : s.labelInactive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function MainTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { state: preparation } = usePreparation();
  // 누를 때마다 값을 바꿔, 연달아 눌러도 안내 시간이 다시 시작되게 합니다.
  const [lockedPressedAt, setLockedPressedAt] = useState<number | null>(null);
  useEffect(() => {
    if (lockedPressedAt === null) return;
    const timer = setTimeout(() => setLockedPressedAt(null), 3500);
    return () => clearTimeout(timer);
  }, [lockedPressedAt]);
  const locked = preparation.status === 'ready' && preparation.data.tabsLocked;
  return (
    <View>
      {locked && lockedPressedAt !== null && (
        <View pointerEvents="none" style={s.toast}>
          <Text role="status" style={s.toastText}>
            첫 과외를 만들면 열려요 · 홈의 네 단계를 따라가 보세요
          </Text>
        </View>
      )}
      <MainNavigation
        onLockedPress={() => setLockedPressedAt(Date.now())}
        items={state.routes.map((route) => ({
          id: route.name,
          label: descriptors[route.key].options.title ?? route.name,
        }))}
        active={state.routes[state.index].name}
        bottomInset={insets.bottom}
        preparationLocked={locked}
        navigationPending={preparation.status !== 'ready'}
        onSelect={(name) => {
          const route = state.routes.find((item) => item.name === name);
          if (!route) return;
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (route.key !== state.routes[state.index].key && !event.defaultPrevented)
            navigateToTab(route.key);
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: '100%',
    left: padding[16],
    right: padding[16],
    marginBottom: padding[12],
    alignItems: 'center',
    zIndex: 1,
  },
  toastText: {
    color: '#FFF',
    backgroundColor: '#575A67',
    paddingHorizontal: padding[12],
    paddingVertical: 10,
    borderRadius: 24,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  bar: {
    flexShrink: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: padding[12],
    paddingHorizontal: padding[24],
    backgroundColor: primitive.white[0],
  },
  item: { alignItems: 'center', gap: gap[4] },
  icon: { width: ICON_SIZE, height: ICON_SIZE },
  label: {
    fontSize: fontSize[12],
    lineHeight: lineHeight[12],
    fontWeight: fontWeight.semiBold,
    letterSpacing: letterSpacing.none,
    textAlign: 'center',
  },
  labelActive: { color: semantic.action.default },
  labelInactive: { color: semantic.text.default.weak },
});
