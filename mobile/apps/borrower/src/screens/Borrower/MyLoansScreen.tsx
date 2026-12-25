import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FileText } from 'lucide-react-native';
import { ScreenContainer, Card, StatusBadge, EmptyState, formatInterestRateLabel } from '@lendwise/shared';
import { apiGetLoans } from '@lendwise/shared';
import { Loan } from '@lendwise/shared';

export const MyLoansScreen: React.FC = () => {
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
      backgroundColor="#0A0E17"
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.title}>My Loans</Text>
        <Text style={styles.subtitle}>Authoritative ledger records for your borrower account</Text>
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
          title="No loans found"
          description={
            statusFilter === 'ALL'
              ? 'You do not have any loans associated with this account.'
              : `You do not have any loans with status "${statusFilter}".`
          }
          icon={<FileText size={32} color="#64748B" />}
        />
      ) : (
        loans.map((loan) => (
          <Card key={loan._id || loan.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.loanNumber}>LOAN #{((loan._id || loan.id) as string).slice(-6).toUpperCase()}</Text>
                <Text style={styles.lenderInfo}>
                  Lender: {loan.lenderId?.name || (typeof loan.lenderId === 'string' ? loan.lenderId.slice(-6) : 'IRA')}
                </Text>
              </View>
              <StatusBadge status={loan.status} />
            </View>

            <View style={styles.metricsGrid}>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Principal</Text>
                <Text style={styles.metricValue}>${loan.principal?.toLocaleString()}</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Total Payable</Text>
                <Text style={styles.metricValue}>${(loan.totalPayable ?? loan.totalAmount)?.toLocaleString()}</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Remaining</Text>
                <Text style={[styles.metricValue, { color: '#3B82F6' }]}>${loan.remainingBalance?.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.cardFooter}>
              <Text style={styles.footerInfo}>
                {formatInterestRateLabel(loan)} · {loan.durationMonths ?? loan.tenureMonths} months tenure · {loan.frequency || 'Monthly'}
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
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  filterChipActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderColor: '#3B82F6',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  filterChipTextActive: {
    color: '#3B82F6',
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
  loanNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  lenderInfo: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#0A0E17',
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
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingTop: 10,
  },
  footerInfo: {
    fontSize: 12,
    color: '#64748B',
  },
});
