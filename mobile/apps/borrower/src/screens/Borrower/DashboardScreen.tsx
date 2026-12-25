import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { DollarSign, Clock, Calendar, ArrowUpRight, ShieldCheck, RefreshCw } from 'lucide-react-native';
import { useAuth } from '@lendwise/shared';
import { ScreenContainer, StatCard, Card, StatusBadge, ConnectivityBanner, formatInterestRateLabel } from '@lendwise/shared';
import { apiGetLoans } from '@lendwise/shared';
import { socketService } from '@lendwise/shared';
import { Loan } from '@lendwise/shared';

export const DashboardScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useAuth();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAuthoritativeState = useCallback(async () => {
    try {
      setError(null);
      const res = await apiGetLoans();
      setLoans(res.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch loans');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAuthoritativeState();

    // Register resync on socket reconnect
    const removeSyncListener = socketService.onAuthoritativeSync(() => {
      fetchAuthoritativeState();
    });

    // Register real-time event notifications
    const unbindPayment = socketService.on('payment:created', () => {
      fetchAuthoritativeState();
    });

    const unbindLoan = socketService.on('loan:created', () => {
      fetchAuthoritativeState();
    });

    return () => {
      removeSyncListener();
      unbindPayment();
      unbindLoan();
    };
  }, [fetchAuthoritativeState]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAuthoritativeState();
  };

  // Metrics computation from authoritative loan records
  const activeLoans = loans.filter((l) => l.status === 'ACTIVE');
  const totalOutstanding = activeLoans.reduce((sum, l) => sum + (l.remainingBalance || 0), 0);
  const totalPrincipal = loans.reduce((sum, l) => sum + (l.principal || 0), 0);
  const totalRepaid = loans.reduce((sum, l) => sum + ((l.totalAmount || 0) - (l.remainingBalance || 0)), 0);

  // Find nearest upcoming installment
  const nextPaymentLoan = activeLoans.find((l) => l.nextDueDate) || activeLoans[0];

  return (
    <ScreenContainer
      backgroundColor="#0A0E17"
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentContainerStyle={styles.container}
    >
      <ConnectivityBanner />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.userName}>{user?.name || 'Borrower'}</Text>
        </View>
        <TouchableOpacity style={styles.badgeContainer} onPress={() => navigation.navigate('Settings')}>
          <ShieldCheck size={14} color="#3B82F6" />
          <Text style={styles.roleBadgeText}>BORROWER</Text>
        </TouchableOpacity>
      </View>

      {/* Overview Stat Cards */}
      <View style={styles.grid}>
        <StatCard
          title="Outstanding Balance"
          value={`$${totalOutstanding.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${activeLoans.length} active loan${activeLoans.length === 1 ? '' : 's'}`}
          icon={<DollarSign size={20} color="#3B82F6" />}
          accentColor="#3B82F6"
          style={styles.fullWidthCard}
        />

        <View style={styles.statRow}>
          <StatCard
            title="Total Borrowed"
            value={`$${totalPrincipal.toLocaleString()}`}
            icon={<Clock size={16} color="#94A3B8" />}
            style={styles.halfCard}
          />
          <StatCard
            title="Total Repaid"
            value={`$${Math.max(0, totalRepaid).toLocaleString()}`}
            icon={<ArrowUpRight size={16} color="#10B981" />}
            style={styles.halfCard}
          />
        </View>
      </View>

      {/* Next Upcoming Payment Card */}
      {nextPaymentLoan ? (
        <Card style={styles.dueCard}>
          <View style={styles.dueHeader}>
            <View style={styles.dueIconBox}>
              <Calendar size={18} color="#3B82F6" />
            </View>
            <View style={styles.dueHeaderText}>
              <Text style={styles.dueLabel}>Next Payment Due</Text>
              <Text style={styles.dueDate}>
                {nextPaymentLoan.nextDueDate
                  ? new Date(nextPaymentLoan.nextDueDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Pending schedule'}
              </Text>
            </View>
            <StatusBadge status={nextPaymentLoan.status} />
          </View>

          <View style={styles.dueDetails}>
            <Text style={styles.dueAmount}>
              ${(nextPaymentLoan.installmentAmount || nextPaymentLoan.remainingBalance || 0).toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Schedule')}>
              <Text style={styles.viewScheduleLink}>View Schedule →</Text>
            </TouchableOpacity>
          </View>
        </Card>
      ) : null}

      {/* Active Loans Section */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your Active Loans</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Loans')}>
          <Text style={styles.seeAllText}>See all ({loans.length})</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <Text style={styles.loadingText}>Syncing loan records...</Text>
      ) : loans.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No loans found</Text>
          <Text style={styles.emptyDesc}>
            You do not currently have any active loan accounts registered with your email.
          </Text>
        </Card>
      ) : (
        loans.slice(0, 3).map((loan) => (
          <Card key={loan._id || loan.id} style={styles.loanCard}>
            <View style={styles.loanRowTop}>
              <View>
                <Text style={styles.loanId}>Loan #{((loan._id || loan.id) as string).slice(-6).toUpperCase()}</Text>
                <Text style={styles.loanPrincipal}>Principal: ${loan.principal?.toLocaleString()}</Text>
              </View>
              <StatusBadge status={loan.status} />
            </View>

            <View style={styles.loanDivider} />

            <View style={styles.loanDetailsRow}>
              <View>
                <Text style={styles.detailLabel}>Remaining</Text>
                <Text style={styles.detailValue}>${loan.remainingBalance?.toLocaleString()}</Text>
              </View>
              <View>
                <Text style={styles.detailLabel}>Interest Rate</Text>
                <Text style={styles.detailValue}>{formatInterestRateLabel(loan)}</Text>
              </View>
              <View>
                <Text style={styles.detailLabel}>Term</Text>
                <Text style={styles.detailValue}>{loan.tenureMonths} mos</Text>
              </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 8,
  },
  greeting: {
    fontSize: 13,
    color: '#94A3B8',
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F9FAFB',
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3B82F6',
    letterSpacing: 0.5,
  },
  grid: {
    marginBottom: 16,
  },
  fullWidthCard: {
    marginBottom: 12,
  },
  statRow: {
    flexDirection: 'row',
    gap: 12,
  },
  halfCard: {
    flex: 1,
  },
  dueCard: {
    borderColor: 'rgba(59, 130, 246, 0.3)',
    backgroundColor: 'rgba(17, 24, 39, 0.95)',
    marginBottom: 20,
  },
  dueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  dueIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dueHeaderText: {
    flex: 1,
  },
  dueLabel: {
    fontSize: 12,
    color: '#94A3B8',
  },
  dueDate: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  dueDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  dueAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: '#3B82F6',
  },
  viewScheduleLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B82F6',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  seeAllText: {
    fontSize: 13,
    color: '#3B82F6',
    fontWeight: '600',
  },
  loadingText: {
    color: '#64748B',
    fontSize: 13,
    textAlign: 'center',
    marginVertical: 16,
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F9FAFB',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
  },
  loanCard: {
    marginBottom: 12,
  },
  loanRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  loanId: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  loanPrincipal: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  loanDivider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: 12,
  },
  loanDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#E2E8F0',
  },
});
