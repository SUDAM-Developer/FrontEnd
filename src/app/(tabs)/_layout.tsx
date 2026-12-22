import { PreparationProvider } from '@/features/home/PreparationProvider';
import { Link, Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { MainTabBar } from '@/features/main/MainTabBar';
import { AuthGate } from '@/features/auth/AuthGate';

export default function TabsLayout() {
  return (
    <AuthGate>
      <PreparationProvider>
        <View style={s.page}>
          <View style={s.phone}>
            <Tabs
              tabBar={(props) => <MainTabBar {...props} />}
              screenOptions={{ headerTitleAlign: 'center', animation: 'fade' }}
            >
              <Tabs.Screen
                name="home"
                options={{
                  title: '홈',
                  headerRight: () => (
                    <Link href="/settings" style={s.settings}>
                      <Text style={s.settingsText}>설정</Text>
                    </Link>
                  ),
                }}
              />
              <Tabs.Screen name="schedule" options={{ title: '일정' }} />
              <Tabs.Screen name="students" options={{ title: '학생' }} />
              <Tabs.Screen name="reports" options={{ title: '리포트' }} />
              <Tabs.Screen name="income" options={{ title: '수입' }} />
            </Tabs>
          </View>
        </View>
      </PreparationProvider>
    </AuthGate>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', backgroundColor: '#f3f4f7' },
  phone: { flex: 1, width: '100%', maxWidth: 440 },
  settings: { paddingHorizontal: 16, paddingVertical: 8 },
  settingsText: { color: '#343845', fontSize: 14 },
});
