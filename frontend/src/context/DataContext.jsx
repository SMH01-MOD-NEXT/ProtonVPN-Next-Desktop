import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Api } from '../utils/Api';

const DataContext = createContext();

export const useData = () => {
    const context = useContext(DataContext);
    if (!context) {
        throw new Error('useData must be used within a DataProvider');
    }
    return context;
};

export const DataProvider = ({ children }) => {
    const [status, setStatus] = useState(null);
    const [vpnStatus, setVpnStatus] = useState({ vpn_state: 'DISCONNECTED' });
    const [servers, setServers] = useState([]);
    const [recentServers, setRecentServers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isServersLoading, setIsServersLoading] = useState(false);

    // Initial Status Check
    const refreshStatus = useCallback(async () => {
        try {
            const data = await Api.get('/api/status');
            setStatus(data);
            if (data && data.vpn_state) {
                setVpnStatus(prev => ({ ...prev, ...data }));
            }
            return data;
        } catch (err) {
            console.error("Failed to fetch status:", err);
            return null;
        }
    }, []);

    // Servers fetching
    const refreshServers = useCallback(async (force = false) => {
        if (isServersLoading) return;
        if (!force && servers.length > 0) return;

        setIsServersLoading(true);
        try {
            const data = await Api.get('/api/servers');
            if (data.success && data.servers) {
                setServers(data.servers);
            }
        } catch (err) {
            console.error("Failed to fetch servers:", err);
        } finally {
            setIsServersLoading(false);
        }
    }, [servers.length, isServersLoading]);

    const refreshRecentServers = useCallback(async () => {
        try {
            const data = await Api.get('/api/vpn/recents');
            if (data && data.success) {
                setRecentServers(data.recents || []);
            }
        } catch (err) {}
    }, []);

    // Full initialization
    useEffect(() => {
        const init = async () => {
            const initialStatus = await refreshStatus();
            if (initialStatus?.logged_in) {
                await Promise.all([
                    refreshServers(),
                    refreshRecentServers()
                ]);
            }
            setIsLoading(false);
        };

        init();
    }, []);

    // SSE for real-time events
    useEffect(() => {
        if (!status?.logged_in) return;

        const eventSource = new EventSource('http://localhost:34115/api/events');

        eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data) {
                    setVpnStatus(data);
                    // If vpn state changes to CONNECTED/DISCONNECTED, maybe refresh status/recents
                    if (data.vpn_state === 'CONNECTED' || data.vpn_state === 'DISCONNECTED') {
                        refreshStatus();
                        refreshRecentServers();
                    }
                }
            } catch (e) {
                console.error("Failed to parse SSE event:", e);
            }
        };

        eventSource.onerror = (err) => {
            console.error("SSE Error:", err);
            eventSource.close();
        };

        return () => eventSource.close();
    }, [status?.logged_in, refreshStatus, refreshRecentServers]);

    const value = {
        status,
        vpnStatus,
        servers,
        recentServers,
        isLoading,
        isServersLoading,
        refreshStatus,
        refreshServers,
        refreshRecentServers,
        setStatus
    };

    return (
        <DataContext.Provider value={value}>
            {children}
        </DataContext.Provider>
    );
};
