import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth, LoadingScreen } from '@lendwise/shared';
import { AuthStack } from './AuthStack';
import { LenderTabs } from './LenderTabs';
import { RoleMismatchScreen } from '../screens/Shared/RoleMismatchScreen';

export const RootNavigator: React.FC = () => {
  const { isAuthenticated, isLoaded, roleMismatch } = useAuth();

  if (!isLoaded) {
    return <LoadingScreen message="Securing Lender session..." accentColor="#05DF72" />;
  }

  return (
    <NavigationContainer>
      {roleMismatch ? (
        <RoleMismatchScreen />
      ) : isAuthenticated ? (
        <LenderTabs />
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
};
