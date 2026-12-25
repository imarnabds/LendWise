import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, FileText, Calendar, Wifi, Settings } from 'lucide-react-native';
import { DashboardScreen } from '../screens/Borrower/DashboardScreen';
import { MyLoansScreen } from '../screens/Borrower/MyLoansScreen';
import { UpcomingDuesScreen } from '../screens/Borrower/UpcomingDuesScreen';
import { ConnectivityScreen } from '../screens/Shared/ConnectivityScreen';
import { SettingsScreen } from '../screens/Shared/SettingsScreen';

const Tab = createBottomTabNavigator();

export const BorrowerTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0F1523',
          borderTopColor: '#1E293B',
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#3B82F6',
        tabBarInactiveTintColor: '#64748B',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size - 2} color={color} />,
        }}
      />
      <Tab.Screen
        name="Loans"
        component={MyLoansScreen}
        options={{
          tabBarLabel: 'My Loans',
          tabBarIcon: ({ color, size }) => <FileText size={size - 2} color={color} />,
        }}
      />
      <Tab.Screen
        name="Schedule"
        component={UpcomingDuesScreen}
        options={{
          tabBarLabel: 'Schedule',
          tabBarIcon: ({ color, size }) => <Calendar size={size - 2} color={color} />,
        }}
      />
      <Tab.Screen
        name="Network"
        component={ConnectivityScreen}
        options={{
          tabBarLabel: 'Network',
          tabBarIcon: ({ color, size }) => <Wifi size={size - 2} color={color} />,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, size }) => <Settings size={size - 2} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};
