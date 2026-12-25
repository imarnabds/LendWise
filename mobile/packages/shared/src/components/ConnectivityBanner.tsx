import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Wifi, WifiOff } from 'lucide-react-native';

interface ConnectivityBannerProps {
  online?: boolean;
  latencyMs?: number;
  onPress?: () => void;
  accentColor?: string;
}

export const ConnectivityBanner: React.FC<ConnectivityBannerProps> = ({
  online = true,
  latencyMs,
  onPress,
  accentColor = '#05DF72',
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.banner,
        online ? styles.bannerOnline : styles.bannerOffline,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.left}>
        {online ? (
          <Wifi size={14} color={accentColor} />
        ) : (
          <WifiOff size={14} color="#EF4444" />
        )}
        <Text style={[styles.text, { color: online ? '#F9FAFB' : '#FCA5A5' }]}>
          {online ? 'API & Real-time Live' : 'Backend Disconnected (Offline)'}
        </Text>
      </View>
      {online && latencyMs !== undefined && (
        <Text style={[styles.latencyText, { color: accentColor }]}>
          {latencyMs}ms
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  bannerOnline: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  bannerOffline: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
  },
  latencyText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
