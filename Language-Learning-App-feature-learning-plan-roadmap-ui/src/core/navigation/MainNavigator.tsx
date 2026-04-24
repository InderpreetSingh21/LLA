// Main Navigator - Drawer (camera swipe) + Bottom Tabs

import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, StyleSheet } from 'react-native';

import type {
  MainDrawerParamList,
  MainTabParamList,
  HomeStackParamList,
  LearnStackParamList,
  CameraStackParamList,
  ReviewStackParamList,
  ProfileStackParamList,
} from '../../types/navigation.types';
import { colors } from '../../theme';

// Screens
import { DashboardScreen } from '../../screens/dashboard/DashboardScreen';
import { FlashcardsScreen } from '../../screens/learning/FlashcardsScreen';
import { QuizScreen } from '../../screens/learning/QuizScreen';
import { LearningPlanRoadmapScreen } from '../../screens/learning/LearningPlanRoadmapScreen';
import { CameraCaptureScreen } from '../../screens/camera/CameraCaptureScreen';
import { VocabConfirmationScreen } from '../../screens/camera/VocabConfirmationScreen';
import { ReviewQueueScreen } from '../../screens/review/ReviewQueueScreen';
import { ProgressOverviewScreen } from '../../screens/progress/ProgressOverviewScreen';

// Tab Icons (simple text for now - can replace with icons later)
function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <View style={styles.tabIcon}>
      <Text style={[styles.tabIconText, focused && styles.tabIconTextFocused]}>
        {label}
      </Text>
    </View>
  );
}

// Stack Navigators for each tab
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
function HomeNavigator() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Dashboard" component={DashboardScreen} />
      <HomeStack.Screen name="Flashcards" component={FlashcardsScreen} />
    </HomeStack.Navigator>
  );
}

const LearnStack = createNativeStackNavigator<LearnStackParamList>();
function LearnNavigator() {
  return (
    <LearnStack.Navigator
      initialRouteName="LearningPlanRoadmap"
      screenOptions={{ headerShown: false }}
    >
      <LearnStack.Screen
        name="LearningPlanRoadmap"
        component={LearningPlanRoadmapScreen}
      />
      <LearnStack.Screen name="Quiz" component={QuizScreen} />
    </LearnStack.Navigator>
  );
}

const CameraStack = createNativeStackNavigator<CameraStackParamList>();
function CameraNavigator() {
  return (
    <CameraStack.Navigator screenOptions={{ headerShown: false }}>
      <CameraStack.Screen name="CameraCapture" component={CameraCaptureScreen} />
      <CameraStack.Screen name="VocabConfirmation" component={VocabConfirmationScreen} />
    </CameraStack.Navigator>
  );
}

const ReviewStack = createNativeStackNavigator<ReviewStackParamList>();
function ReviewNavigator() {
  return (
    <ReviewStack.Navigator screenOptions={{ headerShown: false }}>
      <ReviewStack.Screen name="ReviewQueue" component={ReviewQueueScreen} />
    </ReviewStack.Navigator>
  );
}

const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();
function ProfileNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="ProgressOverview" component={ProgressOverviewScreen} />
    </ProfileStack.Navigator>
  );
}

// Bottom Tab Navigator
const Tab = createBottomTabNavigator<MainTabParamList>();
function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeNavigator}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon label="H" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="LearnTab"
        component={LearnNavigator}
        options={{
          tabBarLabel: 'Learn',
          tabBarIcon: ({ focused }) => <TabIcon label="L" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="ReviewTab"
        component={ReviewNavigator}
        options={{
          tabBarLabel: 'Review',
          tabBarIcon: ({ focused }) => <TabIcon label="R" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileNavigator}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon label="P" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

// Drawer Navigator (Instagram-style swipe right for camera)
const Drawer = createDrawerNavigator<MainDrawerParamList>();

export function MainNavigator() {
  return (
    <Drawer.Navigator
      screenOptions={{
        headerShown: false,
        drawerPosition: 'left',
        drawerType: 'front',
        swipeEdgeWidth: 50,
        drawerStyle: {
          width: '100%',
        },
      }}
      drawerContent={() => null} // Hide drawer content, just use for gesture
    >
      <Drawer.Screen name="Tabs" component={TabNavigator} />
      <Drawer.Screen name="Camera" component={CameraNavigator} />
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.white,
    borderTopColor: colors.border,
    paddingBottom: 4,
    height: 60,
  },
  tabIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  tabIconText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabIconTextFocused: {
    color: colors.primary,
  },
});
