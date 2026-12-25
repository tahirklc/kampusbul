import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  HomeTab: undefined;
  MapTab: undefined;
  CreateTab: undefined;
  FavoritesTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  ItemDetail: { itemId: string };
  EditItem: { itemId: string };
  Notifications: undefined;
  Auth:
    | {
        initialMode?: 'login' | 'register';
        reason?: string;
        redirectToTab?: keyof MainTabParamList;
      }
    | undefined;
};
