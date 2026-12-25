import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Role } from '../types/auth';

interface RoleBadgeProps {
  role: Role;
  style?: ViewStyle;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, style }) => {
  const isLender = role === 'LENDER';
  const color = isLender ? '#05DF72' : '#3B82F6';
  const bg = isLender ? 'rgba(5, 223, 114, 0.14)' : 'rgba(59, 130, 246, 0.14)';
  const label = isLender ? 'LENDER ACCOUNT' : 'BORROWER ACCOUNT';

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: `${color}40` }, style]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
