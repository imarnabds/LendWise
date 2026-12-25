import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

interface LoadingScreenProps {
  message?: string;
  accentColor?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Loading IRA...',
  accentColor = '#05DF72',
}) => {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={accentColor} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090D0C',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  message: {
    marginTop: 16,
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '500',
  },
});
