// websocketManager.js
// Use this in your React frontend to connect to the WebSocket for real-time rule checking

import { io } from 'socket.io-client';

class WebSocketManager {
    private callbacks: {
        progress: Array<(current: number, total: number, checking_rule: string) => void>;
        violation: Array<(rule_data: any) => void>;
        complete: Array<(total_violations: number) => void>;
        connected: Array<() => void>;
        disconnected: Array<() => void>;
    };
    private socket: any;
    private serverUrl: string;

    constructor(serverUrl = import.meta.env.VITE_BACKEND_URL) {
        this.serverUrl = serverUrl;
        this.socket = null;
        this.callbacks = {
            progress: [],
            violation: [],
            complete: [],
            connected: [],
            disconnected: []
        };
    }

    connect(): Promise<void> {
        if (this.socket && this.socket.connected) {
            return Promise.resolve();
        }

        return new Promise<void>((resolve, reject) => {
            this.socket = io(this.serverUrl);
            
            this.socket.on('connect', () => {
                console.log('Connected to WebSocket server');
                this.callbacks.connected.forEach(callback => callback());
                resolve();
            });
            
            this.socket.on('disconnect', () => {
                console.log('Disconnected from WebSocket server');
                this.callbacks.disconnected.forEach(callback => callback());
            });
            
            this.socket.on('connect_error', (error) => {
                console.error('WebSocket connection error:', error);
                reject(error);
            });
            
            this.socket.on('rule_checking_registered', (data) => {
                console.log('Registered for rule updates:', data);
            });
            
            this.socket.on('rule_update', (data) => {
                console.log('Rule update received:', data);
                
                switch(data.type) {
                    case 'progress':
                        this.callbacks.progress.forEach(callback => 
                            callback(data.current, data.total, data.checking_rule)
                        );
                        break;
                    case 'violation_found':
                        this.callbacks.violation.forEach(callback => 
                            callback(data.rule_data)
                        );
                        break;
                    case 'complete':
                        this.callbacks.complete.forEach(callback => 
                            callback(data.total_violations)
                        );
                        this.disconnect(); // Auto-disconnect when complete
                        break;
                }
            });
        });
    }

    startRuleChecking(sessionId) {
        if (!this.socket || !this.socket.connected) {
            throw new Error('WebSocket not connected. Call connect() first.');
        }
        
        this.socket.emit('start_rule_checking', { 
            session_id: sessionId 
        });
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    // Event listeners
    onProgress(callback) {
        this.callbacks.progress.push(callback);
    }

    onViolationFound(callback) {
        this.callbacks.violation.push(callback);
    }

    onComplete(callback) {
        this.callbacks.complete.push(callback);
    }

    onConnected(callback) {
        this.callbacks.connected.push(callback);
    }

    onDisconnected(callback) {
        this.callbacks.disconnected.push(callback);
    }

    // Remove event listeners
    removeCallback(type, callback) {
        const index = this.callbacks[type].indexOf(callback);
        if (index > -1) {
            this.callbacks[type].splice(index, 1);
        }
    }
}

export default WebSocketManager;

// Usage example in React:
/*
import WebSocketManager from './websocketManager';

function MyComponent() {
    const [progress, setProgress] = useState({ current: 0, total: 0, rule: '' });
    const [violations, setViolations] = useState([]);
    const [isChecking, setIsChecking] = useState(false);

    const startRuleChecking = async (sessionId) => {
        const wsManager = new WebSocketManager();
        
        // Set up event listeners
        wsManager.onProgress((current, total, checkingRule) => {
            setProgress({ current, total, rule: checkingRule });
        });
        
        wsManager.onViolationFound((ruleData) => {
            setViolations(prev => [...prev, ruleData]);
        });
        
        wsManager.onComplete((totalViolations) => {
            console.log('Rule checking complete!', totalViolations);
            setIsChecking(false);
        });
        
        try {
            await wsManager.connect();
            wsManager.startRuleChecking(sessionId);
            setIsChecking(true);
            
            // Also make your HTTP request to improve_code
            const formData = new FormData();
            formData.append('session_id', sessionId);
            // ... other form data
            
            const response = await fetch('/improve_code', {
                method: 'POST',
                body: formData
            });
            
            return response.json();
        } catch (error) {
            console.error('Error starting rule checking:', error);
            setIsChecking(false);
        }
    };

    return (
        <div>
            {isChecking && (
                <div>
                    <div>Progress: {progress.current}/{progress.total}</div>
                    <div>Checking: {progress.rule}</div>
                </div>
            )}
            
            <div>
                {violations.map((violation, index) => (
                    <div key={index}>
                        <h4>{violation.tooltip}</h4>
                        <p>{violation.justification}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}
*/