import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Briefcase, User } from 'lucide-react-native';
import { ScreenContainer, Card, StatusBadge, EmptyState, formatInterestRateLabel } from '@lendwise/shared';
import { apiGetLoans } from '@lendwise/shared';
import { Loan } from '@lendwise/shared';

export const ActiveLoansScreen: React.FC = () => {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PAID' | 'OVERDUE'>('ALL');

  const fetchLoans = useCallback(async () => {
    try {
      const res = await apiGetLoans({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      setLoans(res.data || []);
    } catch {
      // Handled silently
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchLoans();
  }, [fetchLoans]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchLoans();
  };

  const filters = ['ALL', 'ACTIVE', 'PAID', 'OVERDUE'] as const;

  return (
    <ScreenContainer
      backgroundColor="#090D0C"
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Loan Portfolio</Text>
        <Text style={styles.subtitle}>Authoritative ledger of originated agreements & risk state</Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {filters.map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[styles.filterChip, statusFilter === filter && styles.filterChipActive]}
            onPress={() => setStatusFilter(filter)}
          >
            <Text style={[styles.filterChipText, statusFilter === filter && styles.filterChipTextActive]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loans.length === 0 && !loading ? (
        <EmptyState
          title="No portfolio records"
          description={
            statusFilter === 'ALL'
              ? 'You have not originated any loans yet.'
              : `No loans found matching status "${statusFilter}".`
          }
          icon={<Briefcase size={32} color="#64748B" />}
        />
      ) : (
        loans.map((loan) => (
          <Card key={loan._id || loan.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.borrowerName}>
                  {loan.borrowerId?.name || (typeof loan.borrowerId === 'string' ? loan.borrowerId.slice(-6) : 'Borrower')}
                </Text>
                <Text style={styles.contact}>
                  {loan.borrowerId?.email || 'Registered Borrower'}
                </Text>
              </View>
              <StatusBadge status={loan.status} />
            </View>

            <View style={styles.metricsGrid}>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Principal Lent</Text>
                <Text style={styles.metricValue}>${loan.principal?.toLocaleString()}</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Total Due</Text>
                <Text style={styles.metricValue}>${(loan.totalPayable ?? loan.totalAmount)?.toLocaleString()}</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Balance Remaining</Text>
                <Text style={[styles.metricValue, { color: '#05DF72' }]}>
                  ${loan.remainingBalance?.toLocaleString()}
                </Text>
              </View>
            </View>

            <View style={styles.cardFooter}>
              <Text style={styles.footerInfo}>
                {formatInterestRateLabel(loan)} · {loan.durationMonths ?? loan.tenureMonths} mo tenure · {loan.frequency || 'Monthly'}
              </Text>
              {loan.nextDueDate ? (
                <Text style={styles.nextDue}>
                  Next: {new Date(loan.nextDueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Text>
              ) : null}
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
    marginBottom: 16,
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
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#121816',
    borderWidth: 1,
    borderColor: '#1F2A25',
  },
  filterChipActive: {
    backgroundColor: 'rgba(5, 223, 114, 0.2)',
    borderColor: '#05DF72',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  filterChipTextActive: {
    color: '#05DF72',
  },
  card: {
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  borrowerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  contact: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#090D0C',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  metricItem: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#1F2A25',
    paddingTop: 10,
  },
  footerInfo: {
    fontSize: 12,
    color: '#64748B',
  },
  nextDue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
});
