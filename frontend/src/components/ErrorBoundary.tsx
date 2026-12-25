import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: ''
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected application error occurred.'
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[IRA ErrorBoundary]', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--ira-ambient-bg, #0B0D13)',
            color: 'var(--ira-text-primary, #F5F6FA)',
            padding: '2rem',
            fontFamily: 'Inter, system-ui, sans-serif'
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              width: '100%',
              background: 'var(--ira-glass-bg-elevated, rgba(23, 27, 39, 0.88))',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              border: '1px solid var(--ira-glass-border-strong, rgba(255,255,255,0.12))',
              borderRadius: '20px',
              padding: '2rem',
              textAlign: 'center',
              boxShadow: '0 24px 64px rgba(0,0,0,0.55)'
            }}
          >
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--ira-mint, #2FE0B0)', letterSpacing: '0.12em', marginBottom: '0.75rem' }}>
              IRA
            </div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              Something went wrong
            </h1>
            <p style={{ fontSize: '0.9rem', color: 'var(--ira-text-secondary)', marginBottom: '1.5rem', lineHeight: 1.5 }}>
              We encountered an unexpected error while rendering this screen. You can try recovering or reload the page.
            </p>
            {import.meta.env.DEV && this.state.errorMessage && (
              <pre
                style={{
                  textAlign: 'left',
                  fontSize: '0.75rem',
                  background: '#050808',
                  border: '1px solid rgba(239,68,68,0.3)',
                  color: 'var(--ira-alert-error-fg)',
                  borderRadius: '8px',
                  padding: '0.75rem',
                  overflowX: 'auto',
                  marginBottom: '1.5rem'
                }}
              >
                {this.state.errorMessage}
              </pre>
            )}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={this.handleReset}
                style={{
                  padding: '0.6rem 1.2rem',
                  borderRadius: '8px',
                  border: '1px solid var(--ira-glass-border-strong)',
                  background: 'transparent',
                  color: 'var(--ira-text-primary)',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                style={{
                  padding: '0.6rem 1.2rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, var(--ira-mint-bright) 0%, var(--ira-mint) 55%, var(--ira-teal) 100%)',
                  color: 'var(--ira-btn-primary-fg)',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                style={{
                  padding: '0.6rem 1.2rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(47, 224, 176, 0.3)',
                  background: 'transparent',
                  color: 'var(--ira-mint, #2FE0B0)',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
