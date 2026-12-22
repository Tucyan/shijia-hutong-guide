import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FormalHomeScreen } from './src/screens/FormalHomeScreen';
import { COLORS } from './src/theme/tokens';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.mapGround} />
      <FormalHomeScreen />
    </SafeAreaProvider>
  );
}

export default App;
