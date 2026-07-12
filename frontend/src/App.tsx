import { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { 
  Activity, Shield, AlertOctagon, 
  Send, Server, Terminal, Mail, PlusCircle, Play, Pause,
  Database, Layout, HardDrive, Network, UserCheck, HelpCircle, Bell, Clock, RefreshCw
} from 'lucide-react';

const BACKEND_URL = 'http://localhost:3001';

interface Log {
  id: string;
  message: string;
  level: string;
  source: string;
  timestamp: string;
  status: string;
  priority: 'LOW' | 'NORMAL' | 'CRITICAL' | null;
  category: string | null;
  aiExplanation: string | null;
}

interface Ticket {
  id: string;
  title: string;
  description: string;
  creatorEmail: string;
  status: string;
  priority: 'LOW' | 'NORMAL' | 'CRITICAL';
  category: string;
  aiExplanation: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Notification {
  id: string;
  title: string;
  body: string;
  status: string;
  error: string | null;
  createdAt: string;
}

interface LlmStatus {
  status: string;
  url: string;
  model: string;
}

export default function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [llmStatus, setLlmStatus] = useState<LlmStatus>({ status: 'checking', url: '', model: '' });
  
  // Data State
  const [logs, setLogs] = useState<Log[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // Simulation State
  const [simulationEnabled, setSimulationEnabled] = useState(false);
  
  // Form States
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketEmail, setTicketEmail] = useState('');
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);

  const [logMsg, setLogMsg] = useState('');
  const [logSource, setLogSource] = useState('PaymentGateway');
  const [logLevel, setLogLevel] = useState('ERROR');
  const [isSubmittingLog, setIsSubmittingLog] = useState(false);

  // Tab State
  const [activeTab, setActiveTab] = useState<'logs' | 'tickets' | 'notifications'>('logs');

  // Fetch initial data
  const fetchData = useCallback(async () => {
    try {
      const [logsRes, ticketsRes, notifsRes, simRes, llmRes] = await Promise.all([
        fetch(`${BACKEND_URL}/logs`).then(r => r.json()),
        fetch(`${BACKEND_URL}/tickets`).then(r => r.json()),
        fetch(`${BACKEND_URL}/notifications`).then(r => r.json()),
        fetch(`${BACKEND_URL}/logs/simulation`).then(r => r.json()),
        fetch(`${BACKEND_URL}/ai/status`).then(r => r.json()),
      ]);

      setLogs(logsRes);
      setTickets(ticketsRes);
      setNotifications(notifsRes);
      setSimulationEnabled(simRes.simulationEnabled);
      setLlmStatus(llmRes);
    } catch (err) {
      console.error('Error fetching initial data:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // Setup socket connection
    const newSocket = io(BACKEND_URL);

    newSocket.on('connect', () => {
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    // Real-time Event Listeners
    newSocket.on('log_update', (updatedLog: Log) => {
      setLogs(prev => {
        const index = prev.findIndex(l => l.id === updatedLog.id);
        if (index > -1) {
          const newLogs = [...prev];
          newLogs[index] = updatedLog;
          return newLogs;
        }
        return [updatedLog, ...prev];
      });
    });

    newSocket.on('ticket_update', (updatedTicket: Ticket) => {
      setTickets(prev => {
        const index = prev.findIndex(t => t.id === updatedTicket.id);
        if (index > -1) {
          const newTickets = [...prev];
          newTickets[index] = updatedTicket;
          return newTickets;
        }
        return [updatedTicket, ...prev];
      });
    });

    newSocket.on('notification_update', (updatedNotif: Notification) => {
      setNotifications(prev => {
        const index = prev.findIndex(n => n.id === updatedNotif.id);
        if (index > -1) {
          const newNotifs = [...prev];
          newNotifs[index] = updatedNotif;
          return newNotifs;
        }
        return [updatedNotif, ...prev];
      });
    });

    return () => {
      newSocket.close();
    };
  }, [fetchData]);

  // Periodic LLM Status Check
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const llmRes = await fetch(`${BACKEND_URL}/ai/status`).then(r => r.json());
        setLlmStatus(llmRes);
      } catch {
        setLlmStatus({ status: 'disconnected', url: '', model: '' });
      }
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // Handlers
  const handleToggleSimulation = async () => {
    const nextState = !simulationEnabled;
    try {
      const res = await fetch(`${BACKEND_URL}/logs/simulation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextState })
      }).then(r => r.json());
      setSimulationEnabled(res.simulationEnabled);
    } catch (err) {
      console.error('Failed to toggle simulation:', err);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTitle || !ticketDesc) return;
    setIsSubmittingTicket(true);
    try {
      await fetch(`${BACKEND_URL}/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: ticketTitle,
          description: ticketDesc,
          creatorEmail: ticketEmail || 'user@company.local'
        })
      });
      setTicketTitle('');
      setTicketDesc('');
      setTicketEmail('');
    } catch (err) {
      console.error('Failed to submit ticket:', err);
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  const handleCreateLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logMsg) return;
    setIsSubmittingLog(true);
    try {
      await fetch(`${BACKEND_URL}/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: logMsg,
          level: logLevel,
          source: logSource
        })
      });
      setLogMsg('');
    } catch (err) {
      console.error('Failed to submit log:', err);
    } finally {
      setIsSubmittingLog(false);
    }
  };

  const handleResolveTicket = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'RESOLVED' ? 'OPEN' : 'RESOLVED';
    try {
      await fetch(`${BACKEND_URL}/tickets/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
    } catch (err) {
      console.error('Failed to update ticket status:', err);
    }
  };

  // Helper styles & Icons
  const getCategoryIcon = (category: string | null) => {
    switch (category?.toLowerCase()) {
      case 'database': return <Database size={16} className="text-cyan-400" />;
      case 'frontend': return <Layout size={16} className="text-purple-400" />;
      case 'backend': return <HardDrive size={16} className="text-indigo-400" />;
      case 'network': return <Network size={16} className="text-amber-400" />;
      case 'user error': return <UserCheck size={16} className="text-emerald-400" />;
      default: return <HelpCircle size={16} className="text-gray-400" />;
    }
  };

  const getPriorityBadge = (priority: string | null) => {
    if (!priority) return <span className="badge badge-pending">Analyzing...</span>;
    switch (priority.toUpperCase()) {
      case 'CRITICAL': return <span className="badge badge-critical">Critical</span>;
      case 'NORMAL': return <span className="badge badge-normal">Normal</span>;
      case 'LOW': return <span className="badge badge-low">Low</span>;
      default: return <span className="badge badge-pending">{priority}</span>;
    }
  };

  // Metrics calculation
  const criticalCount = logs.filter(l => l.priority === 'CRITICAL').length + tickets.filter(t => t.priority === 'CRITICAL').length;
  const dbErrorsCount = logs.filter(l => l.category?.toLowerCase() === 'database').length + tickets.filter(t => t.category?.toLowerCase() === 'database').length;
  const openTicketsCount = tickets.filter(t => t.status !== 'RESOLVED').length;

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '24px 16px' }}>
      
      {/* Header */}
      <header className="glass-panel flex-between" style={{ padding: '20px 24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ background: 'linear-gradient(135deg, #6366f1, #a855f7)', padding: '10px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={26} className="text-white" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.025em', background: 'linear-gradient(to right, #f9fafb, #d1d5db)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>SysGuard</h1>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>AI-Powered Smart Log & Support Gateway</p>
          </div>
        </div>

        {/* Server & LLM status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 16px', borderRadius: '12px', fontSize: '0.82rem', boxShadow: 'none' }}>
            <div className={`pulse-dot ${isConnected ? 'pulse-dot-active' : 'pulse-dot-inactive'}`}></div>
            <span style={{ color: 'var(--text-secondary)' }}>Gateway:</span>
            <span style={{ fontWeight: 600, color: isConnected ? '#34d399' : '#f87171' }}>{isConnected ? 'ONLINE' : 'OFFLINE'}</span>
          </div>

          <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 16px', borderRadius: '12px', fontSize: '0.82rem', boxShadow: 'none' }}>
            <Server size={14} className={llmStatus.status === 'connected' ? 'text-indigo-400' : 'text-gray-400'} />
            <span style={{ color: 'var(--text-secondary)' }}>Local AI:</span>
            <span style={{ fontWeight: 600, color: llmStatus.status === 'connected' ? '#818cf8' : 'var(--text-muted)' }}>
              {llmStatus.status === 'connected' ? 'LM STUDIO' : 'FALLBACK (RULE-BASED)'}
            </span>
          </div>
        </div>
      </header>

      {/* Metrics Row */}
      <section className="dashboard-grid">
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div className="flex-between" style={{ marginBottom: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Active Tickets</span>
            <HelpCircle size={20} className="text-indigo-400" />
          </div>
          <p style={{ fontSize: '2rem', fontWeight: 800 }}>{openTicketsCount}</p>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Awaiting Support response</span>
        </div>

        <div className="glass-panel" style={{ padding: '20px' }}>
          <div className="flex-between" style={{ marginBottom: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Stream Logs</span>
            <Terminal size={20} className="text-cyan-400" />
          </div>
          <p style={{ fontSize: '2rem', fontWeight: 800 }}>{logs.length}</p>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Captured background events</span>
        </div>

        <div className={`glass-panel ${criticalCount > 0 ? 'glow-card-active' : ''}`} style={{ padding: '20px' }}>
          <div className="flex-between" style={{ marginBottom: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Critical Alerts</span>
            <AlertOctagon size={20} className="text-rose-500" />
          </div>
          <p style={{ fontSize: '2rem', fontWeight: 800, color: criticalCount > 0 ? 'var(--color-critical)' : 'white' }}>{criticalCount}</p>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Requires immediate intervention</span>
        </div>

        <div className="glass-panel" style={{ padding: '20px' }}>
          <div className="flex-between" style={{ marginBottom: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Database Faults</span>
            <Database size={20} className="text-amber-400" />
          </div>
          <p style={{ fontSize: '2rem', fontWeight: 800 }}>{dbErrorsCount}</p>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>AI-classified DB incidents</span>
        </div>
      </section>

      {/* Main Workspace */}
      <div className="main-layout">
        
        {/* Left Side: Realtime Feeds */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-panel" style={{ padding: '24px', flexGrow: 1 }}>
            
            {/* Tabs Header */}
            <div className="flex-between" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  onClick={() => setActiveTab('logs')}
                  className={`btn ${activeTab === 'logs' ? '' : 'btn-secondary'}`}
                  style={{ padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem' }}
                >
                  <Terminal size={14} /> System Logs ({logs.length})
                </button>
                <button 
                  onClick={() => setActiveTab('tickets')}
                  className={`btn ${activeTab === 'tickets' ? '' : 'btn-secondary'}`}
                  style={{ padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem' }}
                >
                  <HelpCircle size={14} /> Tickets ({tickets.length})
                </button>
                <button 
                  onClick={() => setActiveTab('notifications')}
                  className={`btn ${activeTab === 'notifications' ? '' : 'btn-secondary'}`}
                  style={{ padding: '8px 16px', borderRadius: '8px', fontSize: '0.85rem' }}
                >
                  <Bell size={14} /> Push Logs ({notifications.length})
                </button>
              </div>

              <button 
                onClick={fetchData} 
                className="btn btn-secondary" 
                style={{ padding: '8px', borderRadius: '8px' }}
                title="Force Refresh Data"
              >
                <RefreshCw size={14} />
              </button>
            </div>

            {/* Logs Tab Content */}
            {activeTab === 'logs' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {logs.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    No system logs captured yet. Toggle simulation on the right!
                  </div>
                ) : (
                  logs.map(log => (
                    <div key={log.id} className="glass-panel animate-slide-in" style={{ padding: '16px', borderRadius: '12px', background: 'rgba(0, 0, 0, 0.2)' }}>
                      <div className="flex-between" style={{ marginBottom: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.72rem', background: log.level === 'ERROR' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: log.level === 'ERROR' ? '#f87171' : '#fbbf24', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>{log.level}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{log.source}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          {log.category && (
                            <span className="badge badge-other" style={{ fontSize: '0.65rem' }}>
                              {getCategoryIcon(log.category)} {log.category}
                            </span>
                          )}
                          {getPriorityBadge(log.priority)}
                        </div>
                      </div>
                      
                      <p style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '8px', fontFamily: 'monospace' }}>
                        {log.message}
                      </p>

                      {log.aiExplanation && (
                        <div style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '8px', background: 'rgba(99, 102, 241, 0.04)', borderLeft: '3px solid var(--primary)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          <strong style={{ color: 'var(--text-primary)' }}>AI Diagnosis: </strong>{log.aiExplanation}
                        </div>
                      )}

                      <div className="flex-between" style={{ marginTop: '10px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={10} />
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </div>
                        <span>Status: <span style={{ color: log.status === 'ANALYZED' ? 'var(--color-low)' : 'var(--text-muted)' }}>{log.status}</span></span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tickets Tab Content */}
            {activeTab === 'tickets' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {tickets.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    No support tickets created yet. Submit one using the form on the right!
                  </div>
                ) : (
                  tickets.map(ticket => (
                    <div key={ticket.id} className="glass-panel animate-slide-in" style={{ padding: '16px', borderRadius: '12px', background: 'rgba(0, 0, 0, 0.2)' }}>
                      <div className="flex-between" style={{ marginBottom: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.72rem', background: ticket.status === 'RESOLVED' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(99, 102, 241, 0.15)', color: ticket.status === 'RESOLVED' ? '#34d399' : '#818cf8', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>{ticket.status}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Mail size={12} /> {ticket.creatorEmail}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <span className="badge badge-other" style={{ fontSize: '0.65rem' }}>
                            {getCategoryIcon(ticket.category)} {ticket.category}
                          </span>
                          {getPriorityBadge(ticket.priority)}
                        </div>
                      </div>

                      <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '6px' }}>{ticket.title}</h3>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>{ticket.description}</p>

                      {ticket.aiExplanation && (
                        <div style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '8px', background: 'rgba(168, 85, 247, 0.04)', borderLeft: '3px solid var(--secondary)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          <strong style={{ color: 'var(--text-primary)' }}>AI Analysis: </strong>{ticket.aiExplanation}
                        </div>
                      )}

                      <div className="flex-between" style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(255, 255, 255, 0.05)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        <div>{new Date(ticket.createdAt).toLocaleString()}</div>
                        <button 
                          onClick={() => handleResolveTicket(ticket.id, ticket.status)}
                          className="btn btn-secondary" 
                          style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '0.72rem' }}
                        >
                          {ticket.status === 'RESOLVED' ? 'Reopen Ticket' : 'Mark as Resolved'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Notifications Tab Content */}
            {activeTab === 'notifications' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {notifications.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    No push alerts sent yet. Alerts are sent for CRITICAL items!
                  </div>
                ) : (
                  notifications.map(notif => (
                    <div key={notif.id} className="glass-panel animate-slide-in" style={{ padding: '16px', borderRadius: '12px', background: 'rgba(0, 0, 0, 0.2)' }}>
                      <div className="flex-between" style={{ marginBottom: '8px' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {new Date(notif.createdAt).toLocaleTimeString()}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: notif.status === 'SENT' ? '#34d399' : '#f87171', fontWeight: 700 }}>
                          FCM STATUS: {notif.status}
                        </span>
                      </div>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-critical)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                        <Bell size={14} /> {notif.title}
                      </h4>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{notif.body}</p>
                      {notif.error && (
                        <p style={{ fontSize: '0.75rem', color: 'var(--color-critical)', marginTop: '4px', fontFamily: 'monospace' }}>
                          Error: {notif.error}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

          </div>
        </section>

        {/* Right Side: Controllers & Creators */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Simulator Panel */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <div className="flex-between" style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={18} className="text-indigo-400" />
                <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Log Simulator</h2>
              </div>
              <button 
                onClick={handleToggleSimulation} 
                className={`btn ${simulationEnabled ? 'btn-secondary' : ''}`}
                style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '8px' }}
              >
                {simulationEnabled ? <Pause size={12} /> : <Play size={12} />}
                {simulationEnabled ? 'Pause Logs' : 'Start Simulation'}
              </button>
            </div>
            
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Simulates real-time system logs popping up from corporate servers. When active, errors are pushed to database and AI pipeline every 20s.
            </p>

            <form onSubmit={handleCreateLog} style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>Manually Inject Custom Log</h3>
              
              <div>
                <input 
                  type="text" 
                  value={logMsg}
                  onChange={(e) => setLogMsg(e.target.value)}
                  placeholder="e.g. Connection pool overflow on main backend host" 
                  className="form-input" 
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Source</label>
                  <select value={logSource} onChange={(e) => setLogSource(e.target.value)} className="form-input" style={{ height: '42px', padding: '0 12px' }}>
                    <option value="Database">Database</option>
                    <option value="AuthService">AuthService</option>
                    <option value="PaymentService">PaymentService</option>
                    <option value="WebFrontend">WebFrontend</option>
                    <option value="DNSServer">DNSServer</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Severity</label>
                  <select value={logLevel} onChange={(e) => setLogLevel(e.target.value)} className="form-input" style={{ height: '42px', padding: '0 12px' }}>
                    <option value="INFO">INFO</option>
                    <option value="WARNING">WARNING</option>
                    <option value="ERROR">ERROR</option>
                  </select>
                </div>
              </div>

              <button type="submit" disabled={isSubmittingLog} className="btn btn-secondary" style={{ width: '100%', fontSize: '0.8rem', gap: '6px' }}>
                <PlusCircle size={14} /> Inject Log Entry
              </button>
            </form>
          </div>

          {/* Ticket Submission Form */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <PlusCircle size={18} className="text-secondary" />
              <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Open Support Ticket</h2>
            </div>

            <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Email Address</label>
                <input 
                  type="email" 
                  value={ticketEmail}
                  onChange={(e) => setTicketEmail(e.target.value)}
                  placeholder="name@company.com" 
                  className="form-input" 
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Ticket Title</label>
                <input 
                  type="text" 
                  value={ticketTitle}
                  onChange={(e) => setTicketTitle(e.target.value)}
                  placeholder="Briefly describe the issue..." 
                  className="form-input" 
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Full Description</label>
                <textarea 
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  placeholder="Provide logs or context. The AI agent will auto-prioritize and categorize this ticket." 
                  className="form-input" 
                  rows={4}
                  required
                  style={{ resize: 'vertical' }}
                />
              </div>

              <button type="submit" disabled={isSubmittingTicket} className="btn" style={{ width: '100%' }}>
                <Send size={14} />
                {isSubmittingTicket ? 'Classifying with AI...' : 'Submit Support Request'}
              </button>
            </form>
          </div>

        </section>

      </div>

    </div>
  );
}
