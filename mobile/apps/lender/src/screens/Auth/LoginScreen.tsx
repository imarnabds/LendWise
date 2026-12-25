import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Mail, Lock, ShieldCheck, ArrowRight } from 'lucide-react-native';
import { useAuth } from '@lendwise/shared';
import { Button, Input, ScreenContainer } from '@lendwise/shared';

interface LoginScreenProps {
  navigation: any;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await login({ email: email.trim().toLowerCase(), password });
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer backgroundColor="#090D0C" contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <ShieldCheck size={34} color="#05DF72" />
        </View>
        <Text style={styles.brandTitle}>IRA Lender</Text>
        <Text style={styles.subtitle}>
          Sign in to originate loans, track borrower risk, and manage portfolio returns
        </Text>
      </View>

      <View style={styles.card}>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Input
          label="Lender Email Address"
          placeholder="lender@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={(val) => {
            setEmail(val);
            if (error) setError(null);
          }}
          leftIcon={<Mail size={18} color="#64748B" />}
          accentColor="#05DF72"
        />

        <Input
          label="Password"
          placeholder="Enter your account password"
          secureTextEntry
          value={password}
          onChangeText={(val) => {
            setPassword(val);
            if (error) setError(null);
          }}
          leftIcon={<Lock size={18} color="#64748B" />}
          accentColor="#05DF72"
        />

        <Button
          title="Sign In to Lender Portal"
          onPress={handleLogin}
          loading={loading}
          accentColor="#05DF72"
          icon={<ArrowRight size={18} color="#051A10" />}
          style={styles.loginBtn}
        />

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Need to register as a lender? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.linkText}>Create Account</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.badgeFooter}>
        <Text style={styles.badgeText}>APP ID: com.lendwise.lender</Text>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(5, 223, 114, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(5, 223, 114, 0.25)',
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#F9FAFB',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: 320,
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#121816',
    borderWidth: 1,
    borderColor: '#1F2A25',
    borderRadius: 20,
    padding: 24,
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
  loginBtn: {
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
    fontWeight: '700',
    color: '#05DF72',
  },
  badgeFooter: {
    alignItems: 'center',
    marginTop: 28,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#3F4E46',
    letterSpacing: 0.8,
  },
});
