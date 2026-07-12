/**
 * Shared API utility for fetching and logging CLI responses.
 */

export const Api = {
    post: async (endpoint, data = {}) => {
        try {
            const res = await fetch(`http://localhost:34115${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            const result = await res.json();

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
            const res = await fetch(`http://localhost:34115${endpoint}`);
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
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            return await res.json();
        } catch (err) {
            console.error(`[API Error] ${endpoint}:`, err);
            return { success: false, error: err.message };
        }
    }
};
