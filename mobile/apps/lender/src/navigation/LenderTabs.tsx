import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { LayoutDashboard, Briefcase, PlusCircle, DollarSign, Wifi, Settings } from 'lucide-react-native';
import { DashboardScreen } from '../screens/Lender/DashboardScreen';
import { ActiveLoansScreen } from '../screens/Lender/ActiveLoansScreen';
import { AddBorrowerScreen } from '../screens/Lender/AddBorrowerScreen';
import { PendingPaymentsScreen } from '../screens/Lender/PendingPaymentsScreen';
import { ConnectivityScreen } from '../screens/Shared/ConnectivityScreen';
import { SettingsScreen } from '../screens/Shared/SettingsScreen';

const Tab = createBottomTabNavigator();

export const LenderTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0E1412',
          borderTopColor: '#1F2A25',
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#05DF72',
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
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size - 2} color={color} />,
        }}
      />
      <Tab.Screen
        name="Portfolio"
        component={ActiveLoansScreen}
        options={{
          tabBarLabel: 'Portfolio',
          tabBarIcon: ({ color, size }) => <Briefcase size={size - 2} color={color} />,
        }}
      />
      <Tab.Screen
        name="AddBorrower"
        component={AddBorrowerScreen}
        options={{
          tabBarLabel: 'Originate',
          tabBarIcon: ({ color, size }) => <PlusCircle size={size - 2} color={color} />,
        }}
      />
      <Tab.Screen
        name="Collections"
        component={PendingPaymentsScreen}
        options={{
          tabBarLabel: 'Collections',
          tabBarIcon: ({ color, size }) => <DollarSign size={size - 2} color={color} />,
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
