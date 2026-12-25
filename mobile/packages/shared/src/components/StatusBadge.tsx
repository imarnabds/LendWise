import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';

interface StatusBadgeProps {
  status: string;
  style?: ViewStyle;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, style }) => {
  const normalized = status.toUpperCase();

  let color = '#94A3B8';
  let bg = 'rgba(148, 163, 184, 0.12)';

  if (normalized === 'ACTIVE') {
    color = '#05DF72';
    bg = 'rgba(5, 223, 114, 0.12)';
  } else if (normalized === 'CLOSED' || normalized === 'PAID' || normalized === 'COMPLETED') {
    color = '#10B981';
    bg = 'rgba(16, 185, 129, 0.12)';
  } else if (normalized === 'OVERDUE' || normalized === 'FAILED') {
    color = '#EF4444';
    bg = 'rgba(239, 68, 68, 0.12)';
  } else if (normalized === 'PARTIAL' || normalized === 'PENDING') {
    color = '#F59E0B';
    bg = 'rgba(245, 158, 11, 0.12)';
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: `${color}40` }, style]}>
      <Text style={[styles.text, { color }]}>{status}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
