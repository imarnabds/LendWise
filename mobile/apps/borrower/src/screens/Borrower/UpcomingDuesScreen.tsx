import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar, AlertCircle } from 'lucide-react-native';
import { ScreenContainer, Card, StatusBadge, EmptyState } from '@lendwise/shared';
import { apiGetLoans } from '@lendwise/shared';
import { Loan } from '@lendwise/shared';

export const UpcomingDuesScreen: React.FC = () => {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDues = useCallback(async () => {
    try {
      const res = await apiGetLoans({ status: 'ACTIVE' });
      setLoans(res.data || []);
    } catch {
      // Handled silently
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDues();
  }, [fetchDues]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDues();
  };

  return (
    <ScreenContainer
      backgroundColor="#0A0E17"
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Payment Schedule</Text>
        <Text style={styles.subtitle}>Scheduled installments and due dates</Text>
      </View>

      {loans.length === 0 && !loading ? (
        <EmptyState
          title="No upcoming dues"
          description="You do not have any active loan installments pending at this time."
          icon={<Calendar size={32} color="#64748B" />}
        />
      ) : (
        loans.map((loan) => (
          <Card key={loan._id || loan.id} style={styles.card}>
            <View style={styles.cardRow}>
              <View style={styles.iconCircle}>
                <Calendar size={18} color="#3B82F6" />
              </View>
              <View style={styles.infoCol}>
                <Text style={styles.loanRef}>Loan #{((loan._id || loan.id) as string).slice(-6).toUpperCase()}</Text>
                <Text style={styles.dueDate}>
                  Due:{' '}
                  {loan.nextDueDate
                    ? new Date(loan.nextDueDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'End of billing cycle'}
                </Text>
              </View>
              <View style={styles.amountCol}>
                <Text style={styles.amount}>
                  ${(loan.installmentAmount || loan.remainingBalance || 0).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                  })}
                </Text>
                <StatusBadge status={loan.status} />
              </View>
            </View>

            <View style={styles.noticeBox}>
              <AlertCircle size={14} color="#64748B" />
              <Text style={styles.noticeText}>
                Payments are recorded by your lender upon receipt. Ensure funds are transferred before the due date.
              </Text>
            </View>
          </Card>
        ))
      )}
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
  card: {
    marginBottom: 12,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoCol: {
    flex: 1,
  },
  loanRef: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  dueDate: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  amountCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3B82F6',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0A0E17',
    padding: 10,
    borderRadius: 8,
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    color: '#64748B',
    lineHeight: 15,
  },
});
