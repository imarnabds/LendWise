import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { UserPlus, DollarSign, Percent, Calendar, FileText, CheckCircle, ArrowRight } from 'lucide-react-native';
import { ScreenContainer, Card, Input, Button, calculateFlatMonthlyInterest } from '@lendwise/shared';
import { apiCreateLoan } from '@lendwise/shared';

export const AddBorrowerScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [borrowerName, setBorrowerName] = useState('');
  const [borrowerEmail, setBorrowerEmail] = useState('');
  const [borrowerPhone, setBorrowerPhone] = useState('');
  const [principal, setPrincipal] = useState('');
  const [interestRate, setInterestRate] = useState('2');
  const [tenureMonths, setTenureMonths] = useState('6');
  const [frequency, setFrequency] = useState<'monthly' | 'weekly' | 'bi-weekly'>('monthly');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Client preview calculations (mirrors canonical backend FLAT_MONTHLY_SIMPLE model)
  const principalNum = parseFloat(principal) || 0;
  const rateNum = parseFloat(interestRate) || 0;
  const tenureNum = parseInt(tenureMonths, 10) || 0;

  const { totalInterest, totalPayable, emi: installmentEstimate } = calculateFlatMonthlyInterest(
    principalNum,
    rateNum,
    tenureNum
  );

  const handleSubmit = async () => {
    if (!borrowerName.trim()) {
      setError('Please provide the borrower name.');
      return;
    }
    if (!borrowerEmail.trim()) {
      setError('Borrower email is required for account association.');
      return;
    }
    if (!borrowerPhone.trim()) {
      setError('Borrower phone number is required to link borrower account.');
      return;
    }
    if (!principalNum || principalNum <= 0) {
      setError('Please specify a valid principal amount.');
      return;
    }
    if (!rateNum || rateNum < 0) {
      setError('Please specify a valid interest rate.');
      return;
    }
    if (!tenureNum || tenureNum <= 0) {
      setError('Tenure must be at least 1 month.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await apiCreateLoan({
        borrowerName: borrowerName.trim(),
        borrowerEmail: borrowerEmail.trim().toLowerCase(),
        borrowerPhone: borrowerPhone.trim(),
        principal: principalNum,
        interestRate: rateNum,
        tenureMonths: tenureNum,
        frequency,
        notes: notes.trim() || undefined,
      });

      Alert.alert(
        'Loan Created Successfully',
        `Originated loan of $${principalNum.toLocaleString()} for ${borrowerName}. Ledger schedule generated.`,
        [
          {
            text: 'View Portfolio',
            onPress: () => {
              // Reset form and go to portfolio
              setBorrowerName('');
              setBorrowerEmail('');
              setBorrowerPhone('');
              setPrincipal('');
              setNotes('');
              navigation.navigate('Portfolio');
            },
          },
        ]
      );
    } catch (err: any) {
      setError(err.message || 'Failed to create loan agreement.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer backgroundColor="#090D0C" contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <UserPlus size={28} color="#05DF72" />
        </View>
        <Text style={styles.title}>Originate New Loan</Text>
        <Text style={styles.subtitle}>Add borrower, set loan terms, and generate schedule</Text>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Borrower Information Card */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Borrower Profile</Text>

        <Input
          label="Borrower Full Name *"
          placeholder="e.g. Michael Vance"
          value={borrowerName}
          onChangeText={(v) => {
            setBorrowerName(v);
            if (error) setError(null);
          }}
          accentColor="#05DF72"
        />

        <Input
          label="Borrower Email Address *"
          placeholder="borrower@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={borrowerEmail}
          onChangeText={(v) => {
            setBorrowerEmail(v);
            if (error) setError(null);
          }}
          accentColor="#05DF72"
        />

        <Input
          label="Contact Phone"
          placeholder="+1 (555) 234-5678"
          keyboardType="phone-pad"
          value={borrowerPhone}
          onChangeText={setBorrowerPhone}
          accentColor="#05DF72"
        />
      </Card>

      {/* Terms & Financial Parameters */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Loan Financial Terms</Text>

        <Input
          label="Principal Amount ($) *"
          placeholder="10000"
          keyboardType="numeric"
          value={principal}
          onChangeText={(v) => {
            setPrincipal(v);
            if (error) setError(null);
          }}
          leftIcon={<DollarSign size={18} color="#64748B" />}
          accentColor="#05DF72"
        />

        <View style={styles.row}>
          <View style={styles.halfCol}>
            <Input
              label="Interest Rate (% per month) *"
              placeholder="2"
              keyboardType="numeric"
              value={interestRate}
              onChangeText={setInterestRate}
              leftIcon={<Percent size={16} color="#64748B" />}
              accentColor="#05DF72"
            />
          </View>
          <View style={styles.halfCol}>
            <Input
              label="Tenure (Months) *"
              placeholder="12"
              keyboardType="numeric"
              value={tenureMonths}
              onChangeText={setTenureMonths}
              leftIcon={<Calendar size={16} color="#64748B" />}
              accentColor="#05DF72"
            />
          </View>
        </View>

        <Text style={styles.fieldLabel}>Payment Frequency</Text>
        <View style={styles.freqRow}>
          {(['monthly', 'bi-weekly', 'weekly'] as const).map((freq) => (
            <TouchableOpacity
              key={freq}
              style={[styles.freqChip, frequency === freq && styles.freqChipActive]}
              onPress={() => setFrequency(freq)}
            >
              <Text style={[styles.freqChipText, frequency === freq && styles.freqChipTextActive]}>
                {freq.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Notes / Loan Purpose (Optional)"
          placeholder="e.g. Small business inventory financing"
          value={notes}
          onChangeText={setNotes}
          accentColor="#05DF72"
        />
      </Card>

      {/* Projection Preview Card */}
      {principalNum > 0 && (
        <Card style={styles.projectionCard}>
          <Text style={styles.projTitle}>Estimated Financial Summary (Flat Monthly Simple)</Text>
          <View style={styles.projRow}>
            <Text style={styles.projKey}>Total Interest:</Text>
            <Text style={styles.projVal}>
              ${totalInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={styles.projRow}>
            <Text style={styles.projKey}>Total Repayable:</Text>
            <Text style={styles.projValBold}>
              ${totalPayable.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={styles.projRow}>
            <Text style={styles.projKey}>Estimated Monthly Due:</Text>
            <Text style={[styles.projValBold, { color: '#05DF72' }]}>
              ${installmentEstimate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
        </Card>
      )}

      <Button
        title="Disburse & Originate Loan"
        onPress={handleSubmit}
        loading={loading}
        accentColor="#05DF72"
        icon={<CheckCircle size={18} color="#051A10" />}
        style={styles.submitBtn}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 8,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(5, 223, 114, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(5, 223, 114, 0.25)',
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
    textAlign: 'center',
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
    textAlign: 'center',
  },
  card: {
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F9FAFB',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfCol: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
    marginBottom: 8,
  },
  freqRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  freqChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#090D0C',
    borderWidth: 1,
    borderColor: '#1F2A25',
  },
  freqChipActive: {
    backgroundColor: 'rgba(5, 223, 114, 0.15)',
    borderColor: '#05DF72',
  },
  freqChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  freqChipTextActive: {
    color: '#05DF72',
  },
  projectionCard: {
    backgroundColor: '#090D0C',
    borderColor: 'rgba(5, 223, 114, 0.25)',
    marginBottom: 20,
  },
  projTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  projRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  projKey: {
    fontSize: 13,
    color: '#94A3B8',
  },
  projVal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F9FAFB',
  },
  projValBold: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  submitBtn: {
    marginTop: 4,
  },
});
