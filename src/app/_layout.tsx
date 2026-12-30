import '@/global.css';

import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { EditorProvider } from '@/features/editor/state/editor-context';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <EditorProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </EditorProvider>
    </GestureHandlerRootView>
  );
}