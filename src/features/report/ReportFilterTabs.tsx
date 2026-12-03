import { Pressable, Text, View } from 'react-native';
import { tabs } from './styles';
import { reportFilters } from './types';
import type { ReportFilter } from './types';

/** 리포트 목록 위의 전체 · 발송 전 · 발송완료 탭 */
export function ReportFilterTabs({
  value,
  onChange,
}: {
  value: ReportFilter;
  onChange: (filter: ReportFilter) => void;
}) {
  return (
    <View role="tablist" style={tabs.bar}>
      {reportFilters.map((filter) => {
        const selected = filter.value === value;
        return (
          <Pressable
            key={filter.value}
            role="tab"
            aria-selected={selected}
            onPress={() => onChange(filter.value)}
            style={[tabs.tab, selected && tabs.tabSelected]}
          >
            <Text style={[tabs.label, selected && tabs.labelSelected]}>{filter.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
