import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ShieldAlert, LogOut, ExternalLink } from 'lucide-react-native';
import { useAuth } from '@lendwise/shared';
import { Button, ScreenContainer } from '@lendwise/shared';

export const RoleMismatchScreen: React.FC = () => {
  const { user, roleMismatchError, logout } = useAuth();

  return (
    <ScreenContainer backgroundColor="#0A0E17" contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <ShieldAlert size={36} color="#EF4444" />
        </View>

        <Text style={styles.badge}>ROLE RESTRICTION</Text>
        <Text style={styles.title}>Access Denied</Text>

        <Text style={styles.message}>
          {roleMismatchError ||
            `This application is IRA Borrower. Your account (${user?.name || 'User'}) is registered as a ${user?.role || 'LENDER'}.`}
        </Text>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Server Role Isolation Active</Text>
          <Text style={styles.infoDesc}>
            IRA strictly isolates Lender and Borrower environments to prevent financial permission conflicts.
            Please open the IRA Lender application to manage disbursements and your loan portfolio.
          </Text>
        </View>

        <Button
          title="Sign Out & Switch Account"
          onPress={logout}
          variant="outline"
          accentColor="#3B82F6"
          icon={<LogOut size={16} color="#3B82F6" />}
          style={styles.actionBtn}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EF4444',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F9FAFB',
    marginBottom: 10,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  infoBox: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
  },
  infoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E2E8F0',
    marginBottom: 4,
  },
  infoDesc: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 16,
  },
  actionBtn: {
    width: '100%',
  },
});
