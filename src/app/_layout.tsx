import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppGuide } from '../components/AppGuide';
import { AppStateProvider, useApp } from '../state/AppState';

function ThemedStack() {
  const { colors, settings, guideOpen, dismissGuide } = useApp();
  const { width } = useWindowDimensions();
  const wide = width >= 600;
  return (
    <View style={{ flex: 1, backgroundColor: colors.surfaceContainerLowest, alignItems: 'center' }}>
      <StatusBar style={settings.theme === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1, width: '100%', maxWidth: wide ? 880 : undefined, backgroundColor: colors.surface }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />
        {guideOpen ? <AppGuide onFinish={(action) => void dismissGuide(action)} /> : null}
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppStateProvider>
        <ThemedStack />
      </AppStateProvider>
    </SafeAreaProvider>
  );
}
