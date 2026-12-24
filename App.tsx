import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { EngagementProvider } from './src/context/EngagementContext';
import { ItemsProvider } from './src/context/ItemsContext';
import { OnboardingProvider } from './src/context/OnboardingContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <OnboardingProvider>
          <AuthProvider>
            <ItemsProvider>
              <EngagementProvider>
                <StatusBar style="light" />
                <AppNavigator />
              </EngagementProvider>
            </ItemsProvider>
          </AuthProvider>
        </OnboardingProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
