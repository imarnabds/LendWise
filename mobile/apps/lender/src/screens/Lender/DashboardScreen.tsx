import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { DollarSign, Users, TrendingUp, PlusCircle, ShieldCheck, ArrowUpRight } from 'lucide-react-native';
import { useAuth } from '@lendwise/shared';
import { ScreenContainer, StatCard, Card, Button, StatusBadge, ConnectivityBanner, formatInterestRateLabel } from '@lendwise/shared';
import { apiGetLoans, apiGetLoanDashboard } from '@lendwise/shared';
import { socketService } from '@lendwise/shared';
import { Loan, LoanDashboardStats } from '@lendwise/shared';

export const DashboardScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useAuth();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [stats, setStats] = useState<LoanDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAuthoritativeData = useCallback(async () => {
    try {
      const [loansRes, statsRes] = await Promise.all([
        apiGetLoans(),
        apiGetLoanDashboard('monthly').catch(() => null),
      ]);
      setLoans(loansRes.data || []);
      if (statsRes) setStats(statsRes);
    } catch {
      // Handled silently
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAuthoritativeData();

    // Re-sync on socket reconnect
    const removeSync = socketService.onAuthoritativeSync(() => {
      fetchAuthoritativeData();
    });

    const unbindLoan = socketService.on('loan:created', () => {
      fetchAuthoritativeData();
    });

    const unbindPayment = socketService.on('payment:created', () => {
      fetchAuthoritativeData();
    });

    return () => {
      removeSync();
      unbindLoan();
      unbindPayment();
    };
  }, [fetchAuthoritativeData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAuthoritativeData();
  };

  // Derive metrics
  const activeLoans = loans.filter((l) => l.status === 'ACTIVE');
  const totalLent = stats?.totalLent ?? loans.reduce((acc, l) => acc + (l.principal || 0), 0);
  const totalCollected = stats?.totalCollected ?? loans.reduce((acc, l) => acc + ((l.totalAmount || 0) - (l.remainingBalance || 0)), 0);
  const recoveryRate = totalLent > 0 ? ((totalCollected / totalLent) * 100).toFixed(1) : '0';

  return (
    <ScreenContainer
      backgroundColor="#090D0C"
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentContainerStyle={styles.container}
    >
      <ConnectivityBanner />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Lender Dashboard</Text>
          <Text style={styles.userName}>{user?.name || 'Private Lender'}</Text>
        </View>
        <TouchableOpacity style={styles.badgeContainer} onPress={() => navigation.navigate('Settings')}>
          <ShieldCheck size={14} color="#05DF72" />
          <Text style={styles.roleBadgeText}>LENDER</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Action: New Loan */}
      <TouchableOpacity
        style={styles.originateBanner}
        onPress={() => navigation.navigate('AddBorrower')}
        activeOpacity={0.85}
      >
        <View style={styles.originateLeft}>
          <PlusCircle size={22} color="#051A10" />
          <View>
            <Text style={styles.originateTitle}>Originate New Loan</Text>
            <Text style={styles.originateSubtitle}>Add borrower, set principal & terms</Text>
          </View>
        </View>
        <ArrowUpRight size={20} color="#051A10" />
      </TouchableOpacity>

      {/* Overview Metrics Grid */}
      <View style={styles.grid}>
        <StatCard
          title="Total Portfolio Disbursed"
          value={`$${totalLent.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${loans.length} total loan origination${loans.length === 1 ? '' : 's'}`}
          icon={<DollarSign size={20} color="#05DF72" />}
          accentColor="#05DF72"
          style={styles.fullWidthCard}
        />

        <View style={styles.statRow}>
          <StatCard
            title="Active Borrowers"
            value={activeLoans.length.toString()}
            icon={<Users size={18} color="#05DF72" />}
            style={styles.halfCard}
          />
          <StatCard
            title="Capital Recovered"
            value={`$${Math.max(0, totalCollected).toLocaleString()}`}
            subtitle={`${recoveryRate}% recovery`}
            icon={<TrendingUp size={18} color="#10B981" />}
            style={styles.halfCard}
          />
        </View>
      </View>

      {/* Recent Portfolio Disbursements */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Portfolio Loans</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Portfolio')}>
          <Text style={styles.seeAllText}>View all ({loans.length})</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <Text style={styles.loadingText}>Loading authoritative portfolio state...</Text>
      ) : loans.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No portfolio loans active</Text>
          <Text style={styles.emptyDesc}>
            Tap "Originate New Loan" above to add a borrower and register your first loan contract.
          </Text>
        </Card>
      ) : (
        loans.slice(0, 4).map((loan) => (
          <Card key={loan._id || loan.id} style={styles.loanCard}>
            <View style={styles.loanRowTop}>
              <View>
                <Text style={styles.borrowerName}>
                  {loan.borrowerId?.name || (typeof loan.borrowerId === 'string' ? loan.borrowerId.slice(-6) : 'Borrower')}
                </Text>
                <Text style={styles.loanPrincipal}>Principal: ${loan.principal?.toLocaleString()}</Text>
              </View>
              <StatusBadge status={loan.status} />
            </View>

            <View style={styles.divider} />

            <View style={styles.loanMetrics}>
              <View>
                <Text style={styles.metricLabel}>Balance Due</Text>
                <Text style={styles.metricVal}>${loan.remainingBalance?.toLocaleString()}</Text>
              </View>
              <View>
                <Text style={styles.metricLabel}>Interest Rate</Text>
                <Text style={styles.metricVal}>{formatInterestRateLabel(loan)}</Text>
              </View>
              <View>
                <Text style={styles.metricLabel}>Tenure</Text>
                <Text style={styles.metricVal}>{loan.tenureMonths} mos</Text>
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
    marginBottom: 16,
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
    backgroundColor: 'rgba(5, 223, 114, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(5, 223, 114, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#05DF72',
    letterSpacing: 0.5,
  },
  originateBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#05DF72',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  originateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  originateTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#051A10',
  },
  originateSubtitle: {
    fontSize: 12,
    color: 'rgba(5, 26, 16, 0.8)',
    marginTop: 2,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  seeAllText: {
    fontSize: 13,
    color: '#05DF72',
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
  borrowerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  loanPrincipal: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#1F2A25',
    marginVertical: 12,
  },
  loanMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 2,
  },
  metricVal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#E2E8F0',
  },
});
