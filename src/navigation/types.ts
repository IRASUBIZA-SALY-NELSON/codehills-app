import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type TabParamList = {
  Home: undefined;
  Shop: undefined;
  Map: undefined;
  Stories: { query?: string } | undefined;
  Profile: undefined;
  /** Reachable from Home, hidden from the bottom bar. */
  Events: undefined;
};

export type RootStackParamList = {
  Landing: undefined;
  /** `createdContact` is set right after sign-up so the form can be prefilled. */
  Login: { createdContact?: string } | undefined;
  Signup: undefined;
  Onboarding: undefined;
  Main: NavigatorScreenParams<TabParamList> | undefined;
  StoryDetails: { storyId: string };
  ProductDetails: { productId: string };
  Cart: undefined;
  Reward: { orderId: string };
  /** `justPlaced` shows the "request received" message after checkout. */
  OrderConfirmation: { orderId: string; justPlaced?: boolean };
  DestinationDetails: { destinationId: string };
  EventDetails: { eventId: string };
  CultureVideos: undefined;
  StartBusiness: undefined;
  CreateBusiness: { mode?: 'create' | 'edit'; materials?: string[] } | undefined;
  BusinessDashboard: { materials?: string[] } | undefined;
  MyOrders: undefined;
  MyStories: undefined;
  SavedPlaces: undefined;
  Language: undefined;
  Help: undefined;
  About: undefined;
  LearningResource: { resourceId: string };
  /** Nazli Tech School offer; shows a checklist until the person has tried the app. */
  JoinCodeHills: undefined;
};

export type RootNav = NativeStackNavigationProp<RootStackParamList>;
