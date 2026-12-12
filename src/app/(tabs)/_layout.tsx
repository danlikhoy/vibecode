import { Tabs } from 'expo-router';
import { Platform, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { glassSurface, Icon, useApplePrefs, useKeyboardVisible } from '../../components/ui';
import { useApp } from '../../state/AppState';

function TabGlyph({ name, focused }: { name: 'sparkles' | 'phone-portrait-outline' | 'folder-outline' | 'settings-outline'; focused: boolean }) {
  const { colors } = useApp();
  return (
    <View
      style={{
        minWidth: 56,
        height: 30,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
      }}
    >
      <Icon name={name} color={focused ? colors.primary : colors.onSurfaceVariant} size={22} />
    </View>
  );
}

export default function TabLayout() {
  const { colors, t } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 600;
  const keyboardVisible = useKeyboardVisible();
  const { reduceTransparency } = useApplePrefs();
  const glass = glassSurface(colors, reduceTransparency);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: 'below-icon',
        tabBarPosition: wide ? 'left' : 'bottom',
        sceneStyle: { backgroundColor: colors.surface },
        tabBarStyle: wide
          ? {
              ...glass,
              width: 96,
              paddingTop: insets.top + 12,
            }
          : ({
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: Math.max(insets.bottom, 10),
              height: 64,
              borderRadius: 32,
              overflow: 'hidden',
              ...glass,
              borderTopWidth: 0,
              paddingTop: 4,
              paddingBottom: 6,
              elevation: 8,
              shadowColor: '#000000',
              shadowOpacity: 0.16,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: 8 },
              ...(Platform.OS === 'web' && !reduceTransparency ? { backdropFilter: 'blur(24px) saturate(180%)' } : {}),
              ...(keyboardVisible ? { display: 'none' } : {}),
            } as object),
        tabBarItemStyle: { height: wide ? 64 : 52 },
        tabBarLabel: ({ focused, children }) => (
          <Text
            style={{
              color: focused ? colors.primary : colors.onSurfaceVariant,
              fontSize: 10,
              fontWeight: focused ? '600' : '500',
              letterSpacing: -0.1,
              marginTop: 1,
            }}
          >
            {children}
          </Text>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.agent,
          tabBarButtonTestID: 'tab-agent',
          tabBarIcon: ({ focused }) => <TabGlyph name="sparkles" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="preview"
        options={{
          title: t.preview,
          tabBarButtonTestID: 'tab-preview',
          tabBarIcon: ({ focused }) => <TabGlyph name="phone-portrait-outline" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="files"
        options={{
          title: t.files,
          tabBarButtonTestID: 'tab-files',
          tabBarIcon: ({ focused }) => <TabGlyph name="folder-outline" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t.settings,
          tabBarButtonTestID: 'tab-settings',
          tabBarIcon: ({ focused }) => <TabGlyph name="settings-outline" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
