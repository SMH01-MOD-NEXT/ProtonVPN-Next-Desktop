/**
 * Shared API utility for fetching and logging CLI responses.
 */

export const API_TOKEN = new URLSearchParams(window.location.search).get('token') || sessionStorage.getItem('api-token') || '';
if (new URLSearchParams(window.location.search).get('token')) {
    sessionStorage.setItem('api-token', API_TOKEN);
}

export const Api = {
    onSudoRequired: null,

    post: async (endpoint, data = {}) => {
        try {
            const doFetch = (payload) => fetch(`http://localhost:34115${endpoint}`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`
                },
                body: JSON.stringify(payload),
            });

            let res = await doFetch(data);
            let result = await res.json();

            // Sudo Interceptor
            if (res.status === 401 && result.requires_password && Api.onSudoRequired) {
                const password = await Api.onSudoRequired();
                if (password === null) {
                    return { success: false, error: "Authentication cancelled." };
                }
                
                // Retry with password
                const newData = { ...data, sudo_password: password };
                res = await doFetch(newData);
                result = await res.json();
            }

            // Log CLI-style messages to browser console
            if (result.message) {
                console.log(`%c[CLI] ${result.message}`, 'color: #6D4AFF; font-weight: bold;');
            }
            if (result.messages && Array.isArray(result.messages)) {
                result.messages.forEach(msg => {
                    console.log(`%c[CLI] ${msg}`, 'color: #6D4AFF; font-weight: bold;');
                });
            }

            return result;
        } catch (err) {
            console.error(`[API Error] ${endpoint}:`, err);
            return { success: false, error: err.message };
        }
    },

    get: async (endpoint) => {
        try {
            const res = await fetch(`http://localhost:34115${endpoint}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });
            return await res.json();
        } catch (err) {
            console.error(`[API Error] ${endpoint}:`, err);
            return { success: false, error: err.message };
        }
    },

    delete: async (endpoint, data) => {
        try {
            const res = await fetch(`http://localhost:34115${endpoint}`, {
                method: 'DELETE',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`
                },
                body: JSON.stringify(data),
            });
            return await res.json();
        } catch (err) {
            console.error(`[API Error] ${endpoint}:`, err);
            return { success: false, error: err.message };
        }
    }
};
