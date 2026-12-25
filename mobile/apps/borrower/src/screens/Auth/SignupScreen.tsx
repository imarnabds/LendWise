import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { UserPlus, User, Mail, Lock, Phone, MapPin, ArrowRight } from 'lucide-react-native';
import { useAuth } from '@lendwise/shared';
import { Button, Input, ScreenContainer } from '@lendwise/shared';

interface SignupScreenProps {
  navigation: any;
}

export const SignupScreen: React.FC<SignupScreenProps> = ({ navigation }) => {
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Please provide your name, email, and password.');
      return;
    }

    if (!phone.trim()) {
      setError('Phone number is required.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await signup({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim(),
        address: address.trim() || undefined,
        role: 'BORROWER',
      });
    } catch (err: any) {
      setError(err.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer backgroundColor="#0A0E17" contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <UserPlus size={32} color="#3B82F6" />
        </View>
        <Text style={styles.brandTitle}>Create Borrower Account</Text>
        <Text style={styles.subtitle}>Register to monitor your loan agreements and payment records</Text>
      </View>

      <View style={styles.card}>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.roleLockedBanner}>
          <Text style={styles.roleLockedText}>Role locked to: BORROWER</Text>
        </View>

        <Input
          label="Full Name *"
          placeholder="e.g. Jane Doe"
          value={name}
          onChangeText={(val) => {
            setName(val);
            if (error) setError(null);
          }}
          leftIcon={<User size={18} color="#64748B" />}
          accentColor="#3B82F6"
        />

        <Input
          label="Email Address *"
          placeholder="borrower@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={(val) => {
            setEmail(val);
            if (error) setError(null);
          }}
          leftIcon={<Mail size={18} color="#64748B" />}
          accentColor="#3B82F6"
        />

        <Input
          label="Password *"
          placeholder="Minimum 8 characters"
          secureTextEntry
          value={password}
          onChangeText={(val) => {
            setPassword(val);
            if (error) setError(null);
          }}
          leftIcon={<Lock size={18} color="#64748B" />}
          accentColor="#3B82F6"
        />

        <Input
          label="Phone Number *"
          placeholder="+1 (555) 000-0000"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          leftIcon={<Phone size={18} color="#64748B" />}
          accentColor="#3B82F6"
        />

        <Input
          label="Residential Address"
          placeholder="Street address, City, Postal Code"
          value={address}
          onChangeText={setAddress}
          leftIcon={<MapPin size={18} color="#64748B" />}
          accentColor="#3B82F6"
        />

        <Button
          title="Create Account"
          onPress={handleSignup}
          loading={loading}
          accentColor="#3B82F6"
          icon={<ArrowRight size={18} color="#FFFFFF" />}
          style={styles.signupBtn}
        />

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.linkText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 40,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.25)',
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F9FAFB',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 18,
  },
  card: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 20,
    padding: 24,
  },
  roleLockedBanner: {
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  roleLockedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B82F6',
    letterSpacing: 0.5,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  signupBtn: {
    marginTop: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 14,
    color: '#94A3B8',
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
});
