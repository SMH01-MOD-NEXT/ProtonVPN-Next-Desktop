import { useState, useEffect, useCallback } from 'react';
import { Api, API_TOKEN } from '../utils/Api';
import { DataContext } from './dataContext';

export const DataProvider = ({ children }) => {
    const [status, setStatus] = useState(null);
    const [vpnStatus, setVpnStatus] = useState({ vpn_state: 'DISCONNECTED' });
    const [servers, setServers] = useState([]);
    const [recentServers, setRecentServers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isServersLoading, setIsServersLoading] = useState(false);
    const [error, setError] = useState(null);

    // Initial Status Check
    const refreshStatus = useCallback(async () => {
        try {
            const data = await Api.get('/api/status');
            if (data && !data.error) {
                setStatus(data);
                if (data.vpn_state) {
                    setVpnStatus(prev => ({ ...prev, ...data }));
                }
            }
            return data;
        } catch (err) {
            console.error("Failed to fetch status (keeping current state):", err);
            // Don't clear status here to avoid sudden logout redirect
            return null;
        }
    }, []);

    // Servers fetching
    const refreshServers = useCallback(async (force = false) => {
        setIsServersLoading(true);
        try {
            const currentStatus = await Api.get('/api/status');
            const locale = currentStatus?.locale || navigator.language.replace('-', '_');
            const lastLocale = localStorage.getItem('pvpn_last_locale');
            
            let needsFetch = force || !lastLocale || lastLocale !== locale;

            // 1. Try local cache first
            const data = await Api.get('/api/servers');
            if (data.success && data.servers && data.servers.length > 0) {
                setServers(data.servers);
                if (!needsFetch) return;
            }

            // 2. If forced, cache empty, or locale changed, fetch from remote if logged in
            if (currentStatus?.logged_in) {
                const fetchRes = await Api.post('/api/servers/fetch', { locale });
                if (fetchRes.success) {
                    localStorage.setItem('pvpn_last_locale', locale);
                    // Update loads too, as full fetch might have reset them
                    await Api.post('/api/servers/loads', {});
                    const dataRetry = await Api.get('/api/servers');
                    if (dataRetry.success && dataRetry.servers) {
                        setServers(dataRetry.servers);
                    }
                }
            }
        } catch (err) {
            console.error("Failed to fetch servers:", err);
        } finally {
            setIsServersLoading(false);
        }
    }, []);

    const refreshRecentServers = useCallback(async () => {
        try {
            const data = await Api.get('/api/vpn/recents');
            if (data && data.success) {
                setRecentServers(data.recents || []);
            }
        } catch {}
    }, []);

    // Full initialization
    useEffect(() => {
        const init = async () => {
            // Reaching the local backend is the only thing allowed to gate the
            // first paint. Server lists and the public IP arrive afterwards and
            // render as placeholders, so a slow or hostile network can never
            // leave the window stuck on the loader.
            const timeout = setTimeout(() => {
                setError("Backend connection timed out. The API server might be stuck or failed to start.");
                setIsLoading(false);
            }, 8000);

            try {
                const initialStatus = await refreshStatus();

                if (!initialStatus || initialStatus.error) {
                    setError("Could not communicate with the VPN backend.");
                } else if (initialStatus.logged_in) {
                    // Deliberately not awaited: the dashboard is usable while
                    // these are still in flight.
                    refreshServers();
                    refreshRecentServers();
                }
            } catch (err) {
                console.error("Critical backend initialization error:", err);
                setError("A critical error occurred while connecting to the backend.");
            } finally {
                clearTimeout(timeout);
                setIsLoading(false);
            }
        };

        init();
    }, [refreshStatus, refreshServers, refreshRecentServers]);

    // SSE for real-time events
    useEffect(() => {
        if (!status?.logged_in || error) return;

        const eventSource = new EventSource('http://localhost:34115/api/events?token=' + API_TOKEN);

        eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data) {
                    setVpnStatus(prev => ({ ...prev, ...data }));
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
            // EventSource reconnects automatically. Closing it here permanently
            // froze the dashboard on the last state after a transient API restart.
            console.error("SSE Error (reconnecting):", err);
        };

        return () => eventSource.close();
    }, [status?.logged_in, error, refreshStatus, refreshRecentServers]);

    useEffect(() => {
        if (!status?.logged_in || error) return;
        const timer = setInterval(refreshStatus, 2000);
        return () => clearInterval(timer);
    }, [status?.logged_in, error, refreshStatus]);

    const value = {
        status,
        vpnStatus,
        servers,
        recentServers,
        isLoading,
        isServersLoading,
        error,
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
