import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth, LoadingScreen } from '@lendwise/shared';
import { AuthStack } from './AuthStack';
import { BorrowerTabs } from './BorrowerTabs';
import { RoleMismatchScreen } from '../screens/Shared/RoleMismatchScreen';

export const RootNavigator: React.FC = () => {
  const { isAuthenticated, isLoaded, roleMismatch } = useAuth();

  if (!isLoaded) {
    return <LoadingScreen message="Securing Borrower session..." accentColor="#3B82F6" />;
  }

  return (
    <NavigationContainer>
      {roleMismatch ? (
        <RoleMismatchScreen />
      ) : isAuthenticated ? (
        <BorrowerTabs />
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
};
