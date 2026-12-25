import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Wifi, Server, Radio, RefreshCw, CheckCircle, XCircle } from 'lucide-react-native';
import { ScreenContainer, Card, Button } from '@lendwise/shared';
import { checkConnectivity } from '@lendwise/shared';
import { socketService } from '@lendwise/shared';
import { getEnvConfig } from '@lendwise/shared';

export const ConnectivityScreen: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [apiStatus, setApiStatus] = useState<{ ok: boolean; latencyMs: number; status?: string; error?: string } | null>(null);
  const [socketConnected, setSocketConnected] = useState(socketService.isConnected());
  const env = getEnvConfig();

  const runConnectivityCheck = async () => {
    setTesting(true);
    try {
      const res = await checkConnectivity();
      setApiStatus(res);
      setSocketConnected(socketService.isConnected());
    } finally {
      setTesting(false);
    }
  };

  useEffect(() => {
    runConnectivityCheck();

    const interval = setInterval(() => {
      setSocketConnected(socketService.isConnected());
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <ScreenContainer backgroundColor="#0A0E17" contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>System Connectivity</Text>
        <Text style={styles.subtitle}>Real-time monitoring of backend APIs & WebSocket sync</Text>
      </View>

      {/* REST API Status */}
      <Card style={styles.card}>
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: apiStatus?.ok ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)' }]}>
            <Server size={20} color={apiStatus?.ok ? '#10B981' : '#EF4444'} />
          </View>
          <View style={styles.infoCol}>
            <Text style={styles.rowTitle}>REST API Server</Text>
            <Text style={styles.rowSubtitle}>Express 5 / Node.js Backend</Text>
          </View>
          <View style={styles.statusBadge}>
            {apiStatus?.ok ? (
              <CheckCircle size={16} color="#10B981" />
            ) : (
              <XCircle size={16} color="#EF4444" />
            )}
            <Text style={[styles.statusText, { color: apiStatus?.ok ? '#10B981' : '#EF4444' }]}>
              {apiStatus?.ok ? `${apiStatus.latencyMs}ms` : 'Offline'}
            </Text>
          </View>
        </View>

        <View style={styles.detailList}>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Endpoint</Text>
            <Text style={styles.detailValue} numberOfLines={1}>{env.API_URL}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Health Endpoint</Text>
            <Text style={styles.detailValue}>/api/health</Text>
          </View>
        </View>
      </Card>

      {/* Socket.IO Real-time Status */}
      <Card style={styles.card}>
        <View style={styles.cardRow}>
          <View style={[styles.iconBox, { backgroundColor: socketConnected ? 'rgba(59, 130, 246, 0.15)' : 'rgba(245, 158, 11, 0.15)' }]}>
            <Radio size={20} color={socketConnected ? '#3B82F6' : '#F59E0B'} />
          </View>
          <View style={styles.infoCol}>
            <Text style={styles.rowTitle}>Socket.IO Real-Time Stream</Text>
            <Text style={styles.rowSubtitle}>Event delivery & re-sync signals</Text>
          </View>
          <View style={styles.statusBadge}>
            <Text style={[styles.statusText, { color: socketConnected ? '#3B82F6' : '#F59E0B' }]}>
              {socketConnected ? 'Connected' : 'Reconnecting'}
            </Text>
          </View>
        </View>

        <View style={styles.detailList}>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Socket Host</Text>
            <Text style={styles.detailValue} numberOfLines={1}>{env.SOCKET_URL}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Auth Strategy</Text>
            <Text style={styles.detailValue}>JWT Handshake Token</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Sync Mode</Text>
            <Text style={styles.detailValue}>Authoritative API Re-fetch</Text>
          </View>
        </View>
      </Card>

      {/* Environment Specification */}
      <Card style={styles.card}>
        <Text style={styles.sectionHeading}>Application Profile</Text>
        <View style={styles.detailList}>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Application</Text>
            <Text style={styles.detailValue}>IRA Borrower</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>App Identifier</Text>
            <Text style={styles.detailValue}>com.lendwise.borrower</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>OS Platform</Text>
            <Text style={styles.detailValue}>{Platform.OS} ({Platform.Version})</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Direct DB Access</Text>
            <Text style={[styles.detailValue, { color: '#EF4444' }]}>Disabled (REST-Only)</Text>
          </View>
        </View>
      </Card>

      <Button
        title="Ping & Test Sync"
        onPress={runConnectivityCheck}
        loading={testing}
        accentColor="#3B82F6"
        icon={<RefreshCw size={16} color="#FFFFFF" />}
        style={styles.refreshBtn}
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
  card: {
    marginBottom: 14,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoCol: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  rowSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  detailList: {
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingTop: 10,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailKey: {
    fontSize: 12,
    color: '#64748B',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E2E8F0',
    maxWidth: '65%',
    textAlign: 'right',
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F9FAFB',
    marginBottom: 10,
  },
  refreshBtn: {
    marginTop: 8,
  },
});
