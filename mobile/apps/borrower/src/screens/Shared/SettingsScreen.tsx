import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { User, Mail, Phone, MapPin, Shield, LogOut, Info, ExternalLink } from 'lucide-react-native';
import { useAuth } from '@lendwise/shared';
import { ScreenContainer, Card, Button, RoleBadge } from '@lendwise/shared';

export const SettingsScreen: React.FC = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of your IRA Borrower account?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: logout },
      ]
    );
  };

  return (
    <ScreenContainer backgroundColor="#0A0E17" contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings & Account</Text>
        <Text style={styles.subtitle}>Profile details and application preferences</Text>
      </View>

      {/* Profile Card with Explicit Role Distinction */}
      <Card style={styles.profileCard}>
        <View style={styles.avatarRow}>
          <View style={styles.avatar}>
            <User size={30} color="#3B82F6" />
          </View>
          <View style={styles.avatarInfo}>
            <Text style={styles.userName}>{user?.name || 'Borrower Account'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'No email registered'}</Text>
          </View>
        </View>

        {/* Role Distinction Badge */}
        <View style={styles.roleBanner}>
          <View style={styles.roleBannerLeft}>
            <Shield size={16} color="#3B82F6" />
            <Text style={styles.roleBannerLabel}>Account Type</Text>
          </View>
          <RoleBadge role="BORROWER" />
        </View>

        <View style={styles.infoList}>
          {user?.phone ? (
            <View style={styles.infoRow}>
              <Phone size={14} color="#64748B" />
              <Text style={styles.infoText}>{user.phone}</Text>
            </View>
          ) : null}
          {user?.address ? (
            <View style={styles.infoRow}>
              <MapPin size={14} color="#64748B" />
              <Text style={styles.infoText}>{user.address}</Text>
            </View>
          ) : null}
        </View>
      </Card>

      {/* Application Details */}
      <Card style={styles.appCard}>
        <Text style={styles.sectionHeading}>About IRA Borrower</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Application Name</Text>
          <Text style={styles.detailValue}>IRA Borrower</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Bundle Identifier</Text>
          <Text style={styles.detailValue}>com.lendwise.borrower</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Version</Text>
          <Text style={styles.detailValue}>1.0.0 (Foundation)</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Security Strategy</Text>
          <Text style={styles.detailValue}>Hardware SecureStore</Text>
        </View>
      </Card>

      <Button
        title="Sign Out of Account"
        onPress={handleLogout}
        variant="danger"
        icon={<LogOut size={16} color="#FFFFFF" />}
        style={styles.logoutBtn}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 20,
    marginTop: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F9FAFB',
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
  },
  profileCard: {
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  userEmail: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
  roleBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0A0E17',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  roleBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleBannerLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  infoList: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#94A3B8',
  },
  appCard: {
    marginBottom: 24,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F9FAFB',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  detailLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  logoutBtn: {
    marginTop: 8,
  },
});
