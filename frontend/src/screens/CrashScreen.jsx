import React, { useState } from 'react';
import { Api } from '../utils/Api';

const CrashScreen = ({ error }) => {
    const [logs, setLogs] = useState(null);
    const [isCollecting, setIsCollecting] = useState(false);

    const collectLogs = async () => {
        setIsCollecting(true);
        try {
            const data = await Api.get('/api/logs');
            const logText = Object.entries(data)
                .map(([file, content]) => `=== ${file} ===\n${content}\n`)
                .join('\n');
            setLogs(logText);
        } catch (err) {
            setLogs("Could not connect to API to fetch logs.\nCheck if the backend process is running.");
        } finally {
            setIsCollecting(false);
        }
    };

    const copyToClipboard = () => {
        if (logs) {
            navigator.clipboard.writeText(logs);
            alert("Logs copied to clipboard!");
        }
    };

    const downloadLogs = () => {
        if (logs) {
            const element = document.createElement("a");
            const file = new Blob([logs], { type: 'text/plain' });
            element.href = URL.createObjectURL(file);
            element.download = "pvpn_crash_logs.txt";
            document.body.appendChild(element);
            element.click();
        }
    };

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
            background: '#0d0d0d',
            color: 'white',
            fontFamily: 'sans-serif',
            padding: '20px',
            textAlign: 'center'
        }}>
            <h1 style={{ color: '#ff4d4d', fontSize: '2.5rem', marginBottom: '10px' }}>Oops! Something went wrong</h1>
            <p style={{ color: '#ccc', marginBottom: '30px', maxWidth: '600px' }}>
                The application encountered a critical error or could not connect to the VPN backend.
                {error && <span style={{ display: 'block', marginTop: '10px', color: '#ff9999' }}>Error: {error}</span>}
            </p>

            <div style={{ display: 'flex', gap: '15px', marginBottom: '30px' }}>
                <button
                    onClick={() => window.location.reload()}
                    style={{
                        padding: '12px 24px',
                        background: '#333',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: 'bold'
                    }}
                >
                    Retry Launch
                </button>
                <button
                    onClick={collectLogs}
                    disabled={isCollecting}
                    style={{
                        padding: '12px 24px',
                        background: '#6d4aff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: 'bold',
                        opacity: isCollecting ? 0.5 : 1
                    }}
                >
                    {isCollecting ? 'Collecting...' : 'Collect Logs'}
                </button>
            </div>

            {logs && (
                <div style={{ width: '100%', maxWidth: '800px', textAlign: 'left' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                        <span style={{ color: '#888' }}>Diagnostic Information:</span>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <span onClick={copyToClipboard} style={{ cursor: 'pointer', color: '#6d4aff', fontSize: '0.9rem' }}>Copy</span>
                            <span onClick={downloadLogs} style={{ cursor: 'pointer', color: '#6d4aff', fontSize: '0.9rem' }}>Download</span>
                        </div>
                    </div>
                    <pre style={{
                        background: '#1a1a1a',
                        padding: '15px',
                        borderRadius: '8px',
                        overflowX: 'auto',
                        maxHeight: '300px',
                        fontSize: '0.8rem',
                        border: '1px solid #333'
                    }}>
                        {logs}
                    </pre>
                </div>
            )}

            <p style={{ marginTop: '30px', color: '#666', fontSize: '0.8rem' }}>
                ProtonVPN-Next Desktop • v1.0.0
            </p>
        </div>
    );
};

export default CrashScreen;
