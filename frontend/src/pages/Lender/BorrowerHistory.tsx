import React, { useState, useEffect, useCallback } from 'react';
import { Search, Archive } from 'lucide-react';
import { Card } from '../../components/Card';
import { SkeletonTable, EmptyState, ErrorState } from '../../design-system/components/StateViews';
import { apiGetBorrowerHistory } from '../../api';
import { formatInterestRateLabel } from '../../utils/interest';
import styles from './BorrowerList.module.css';

interface HistoryItem {
  id: string;
  name: string;
  principalAmount: number;
  interestRate: number;
  interestModel?: string;
  interestRateUnit?: string | null;
  isLegacyInterestModel?: boolean;
  interestRateLabel?: string;
  durationMonths: number;
  startDate: string;
  deletedAt: string | null;
}

export const BorrowerHistory: React.FC = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiGetBorrowerHistory();
      setHistory(data.history || []);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load borrower history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const filtered = history.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  const formatINR = (v: number) => `₹${(v || 0).toLocaleString('en-IN')}`;

  return (
    <div className={styles.container}>
      <Card
        title="Archived Borrowers"
        subtitle="Soft-deleted loan records retained for audit history"
        noPadding
      >
        <div className={styles.header}>
          <div className={styles.searchBox}>
            <Search size={18} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search archived borrowers..."
              className={styles.searchInput}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search archived borrowers"
            />
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={5} />
        ) : errorMsg ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={errorMsg} onRetry={fetchHistory} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Archive size={24} />}
            title="No archived records"
            description="Loans moved to history from Active Loans will be preserved here."
          />
        ) : (
          <>
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Borrower Name</th>
                    <th>Principal</th>
                    <th>Rate</th>
                    <th>Duration</th>
                    <th>Start Date</th>
                    <th>Archived On</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td className={styles.nameCell}>{item.name}</td>
                      <td className="ira-tabular">{formatINR(item.principalAmount)}</td>
                      <td>{formatInterestRateLabel(item)}</td>
                      <td>{item.durationMonths} mo</td>
                      <td>{item.startDate}</td>
                      <td>{item.deletedAt || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.mobileCards}>
              {filtered.map((item) => (
                <div key={item.id} className={styles.mobileCard}>
                  <div className={styles.nameCell}>{item.name}</div>
                  <div className={styles.mobileCardGrid}>
                    <div>
                      <span className={styles.mcLabel}>Principal</span>
                      <span className="ira-tabular">{formatINR(item.principalAmount)}</span>
                    </div>
                    <div>
                      <span className={styles.mcLabel}>Rate / Term</span>
                      <span>{formatInterestRateLabel(item)} · {item.durationMonths}m</span>
                    </div>
                    <div>
                      <span className={styles.mcLabel}>Started</span>
                      <span>{item.startDate}</span>
                    </div>
                    <div>
                      <span className={styles.mcLabel}>Archived</span>
                      <span>{item.deletedAt || '—'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
};
