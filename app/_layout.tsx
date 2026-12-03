import { Tabs, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import * as Linking from 'expo-linking';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { DataProvider } from '../src/context/DataContext';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { supabase } from '../src/lib/supabase';
import { colors } from '../src/theme';
import Login from './login';

const tabIcons = {
  index: 'home-variant-outline',
  'my-data': 'database-outline',
  buyer: 'chart-box-outline',
  settings: 'cog-outline',
  profile: 'account-circle-outline',
} as const;

function TabIcon({ name, focused }: { name: keyof typeof tabIcons; focused: boolean }) {
  return (
    <View style={tabStyles.iconWrap}>
      <MaterialCommunityIcons
        name={tabIcons[name]}
        size={22}
        color={focused ? colors.goldSoft : colors.textMuted}
      />
    </View>
  );
}

const tabStyles = StyleSheet.create({
  iconWrap: { alignItems: 'center', justifyContent: 'center', minHeight: 26 },
});

function AppTabs() {
  const { session, initializing } = useAuth();

  if (initializing) return null;
  if (!session) return <Login />;

  return (
    <DataProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.bg },
          tabBarStyle: {
            backgroundColor: colors.bgRaised,
            borderTopColor: colors.border,
            borderTopWidth: StyleSheet.hairlineWidth,
            height: 72,
            paddingTop: 9,
            paddingBottom: 10,
          },
          tabBarActiveTintColor: colors.goldSoft,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '700',
            letterSpacing: 0.2,
            marginTop: 2,
          },
          tabBarItemStyle: { paddingVertical: 1 },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ focused }) => <TabIcon name="index" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="my-data"
          options={{
            title: 'My Data',
            tabBarIcon: ({ focused }) => <TabIcon name="my-data" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="buyer"
          options={{
            title: 'Buyer',
            tabBarIcon: ({ focused }) => <TabIcon name="buyer" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ focused }) => <TabIcon name="settings" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarIcon: ({ focused }) => <TabIcon name="profile" focused={focused} />,
          }}
        />
        <Tabs.Screen name="data-profile" options={{ href: null }} />
        <Tabs.Screen name="surveys" options={{ href: null }} />
        <Tabs.Screen name="login" options={{ href: null }} />
        <Tabs.Screen name="check-email" options={{ href: null }} />
        <Tabs.Screen name="account" options={{ href: null }} />
        <Tabs.Screen name="debug" options={{ href: null }} />
      </Tabs>
    </DataProvider>
  );
}

function AuthLinkHandler() {
  const router = useRouter();

  useEffect(() => {
    const handleUrl = async (url: string) => {
      const parsed = Linking.parse(url);
      const code = typeof parsed.queryParams?.code === 'string' ? parsed.queryParams.code : null;

      if (!code) return;

      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) router.replace('/account');
    };

    Linking.getInitialURL().then((url) => {
      if (url) handleUrl(url);
    });

    const sub = Linking.addEventListener('url', ({ url }) => handleUrl(url));

    return () => sub.remove();
  }, [router]);

  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <StatusBar style="light" />
          <AuthLinkHandler />
          <AppTabs />
        </SafeAreaView>
      </SafeAreaProvider>
    </AuthProvider>
  );
}
