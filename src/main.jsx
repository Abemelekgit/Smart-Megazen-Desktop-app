import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('React crash:', error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{
          position: 'fixed', inset: 0,
          background: '#0f172a', color: '#f8fafc',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          padding: '2rem', fontFamily: 'monospace',
          gap: '1rem',
        }}>
          <div style={{ fontSize: '1.5rem', color: '#f87171' }}>
            ⚠ React Render Error
          </div>
          <div style={{
            background: '#1e293b', padding: '1.5rem', borderRadius: '8px',
            maxWidth: '800px', width: '100%', whiteSpace: 'pre-wrap',
            color: '#fbbf24', fontSize: '0.85rem', overflowY: 'auto',
            maxHeight: '60vh',
          }}>
            {this.state.error?.message}
            {'\n\n'}
            {this.state.error?.stack}
          </div>
          <button
            onClick={() => this.setState({ error: null })}
            style={{
              background: '#3b82f6', color: 'white', border: 'none',
              padding: '0.5rem 1.5rem', borderRadius: '6px', cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
