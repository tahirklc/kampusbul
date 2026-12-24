import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createNavigationContainerRef, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SplashScreen } from '../components/SplashScreen';
import { useAuth } from '../context/AuthContext';
import { useEngagement } from '../context/EngagementContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';
import { AuthScreen } from '../screens/AuthScreen';
import { CreateItemScreen } from '../screens/CreateItemScreen';
import { EditItemScreen } from '../screens/EditItemScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ItemDetailScreen } from '../screens/ItemDetailScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import type { MainTabParamList, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

function MainTabsNavigator() {
  const insets = useSafeAreaInsets();
  const { colors, gradients } = useTheme();
  const { savedIds } = useEngagement();
  const bottomPadding = Math.max(insets.bottom, 10);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 62 + bottomPadding,
          paddingBottom: bottomPadding,
          paddingTop: 8,
          shadowColor: colors.shadow,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
          elevation: 12,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginTop: 2,
        },
        tabBarIcon: ({ focused, color, size }) => {
          if (route.name === 'HomeTab') {
            return (
              <Ionicons
                name={focused ? 'compass' : 'compass-outline'}
                size={size}
                color={color}
              />
            );
          }
          if (route.name === 'FavoritesTab') {
            return (
              <Ionicons
                name={focused ? 'heart' : 'heart-outline'}
                size={size}
                color={focused ? colors.lost : color}
              />
            );
          }
          if (route.name === 'CreateTab') {
            return (
              <LinearGradient
                colors={gradients.primaryBtn}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.inlineCreateIcon, focused && styles.inlineCreateIconFocused]}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
              </LinearGradient>
            );
          }
          return (
            <Ionicons
              name={focused ? 'person-circle' : 'person-circle-outline'}
              size={size + 2}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: 'Keşfet' }} />
      <Tab.Screen
        name="FavoritesTab"
        component={FavoritesScreen}
        options={{
          title: 'Favoriler',
          tabBarBadge: savedIds.length > 0 ? savedIds.length : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.lost,
            color: '#FFFFFF',
            fontSize: 10,
            fontWeight: '800',
          },
        }}
      />
      <Tab.Screen name="CreateTab" component={CreateItemScreen} options={{ title: 'İlan Ver' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profilim' }} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { loading: authLoading } = useAuth();
  const { loaded: onboardingLoaded, hasSeenOnboarding, completeOnboarding } = useOnboarding();
  const { colors } = useTheme();
  const [showSplash, setShowSplash] = useState(true);

  const appReady = !authLoading && onboardingLoaded;

  const handleFinishOnboarding = async (openAuthAfter = false) => {
    await completeOnboarding();
    if (openAuthAfter) {
      setTimeout(() => {
        if (navigationRef.isReady()) {
          navigationRef.navigate('Auth', { initialMode: 'register' });
        }
      }, 60);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {appReady ? (
        !hasSeenOnboarding ? (
          <OnboardingScreen onComplete={handleFinishOnboarding} />
        ) : (
          <NavigationContainer ref={navigationRef}>
            <Stack.Navigator
              screenOptions={{
                headerStyle: { backgroundColor: colors.darkBg },
                headerTintColor: '#FFFFFF',
                headerTitleStyle: { fontWeight: '800', fontSize: 17 },
                headerShadowVisible: false,
              }}
            >
              <Stack.Screen
                name="MainTabs"
                component={MainTabsNavigator}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="ItemDetail"
                component={ItemDetailScreen}
                options={{ title: 'İlan Detayı', headerBackTitle: 'Geri' }}
              />
              <Stack.Screen
                name="EditItem"
                component={EditItemScreen}
                options={{ title: 'İlanı Düzenle', headerBackTitle: 'Geri' }}
              />
              <Stack.Screen
                name="Notifications"
                component={NotificationsScreen}
                options={{ title: 'Bildirimler', headerBackTitle: 'Geri' }}
              />
              <Stack.Screen
                name="Auth"
                component={AuthScreen}
                options={{
                  headerShown: false,
                  presentation: 'modal',
                  animation: 'slide_from_bottom',
                }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        )
      ) : null}

      {showSplash ? (
        <SplashScreen ready={appReady} onFinish={() => setShowSplash(false)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  inlineCreateIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineCreateIconFocused: {
    transform: [{ scale: 1.08 }],
  },
});
