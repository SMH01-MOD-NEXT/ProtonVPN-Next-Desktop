/**
 * Shared API utility for fetching and logging CLI responses.
 */

import { t } from '../i18n.js';

const query = new URLSearchParams(window.location.search);

export const API_TOKEN = query.get('token') || sessionStorage.getItem('api-token') || '';
if (query.get('token')) {
    sessionStorage.setItem('api-token', API_TOKEN);
}

// The port is handed over the same way as the token, because a development run
// deliberately uses a different one from an installed build. Hard-coding 34115
// here meant a dev window talked to whichever backend happened to own that port
// -- usually not its own, hence a steady stream of 401s.
const API_PORT = query.get('port') || sessionStorage.getItem('api-port') || '34115';
if (query.get('port')) {
    sessionStorage.setItem('api-port', API_PORT);
}

export const API_BASE = `http://localhost:${API_PORT}`;

export const Api = {
    onSudoRequired: null,

    /**
     * Called when the backend rejects our token outright, as opposed to asking
     * for a sudo password. There is no recovering from it in place: the token
     * is fixed for the lifetime of the window, so the caller is expected to
     * stop polling and say something, rather than retry forever.
     */
    onUnauthorized: null,

    post: async (endpoint, data = {}) => {
        try {
            const doFetch = (payload) => fetch(`${API_BASE}${endpoint}`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`
                },
                body: JSON.stringify(payload),
            });

            let res = await doFetch(data);
            let result = await res.json();

            // Sudo Interceptor. A wrong password asks again (up to 3 times)
            // instead of surfacing sudo's localized error text.
            let sudoAttempts = 0;
            while (res.status === 401 && result.requires_password && Api.onSudoRequired && sudoAttempts < 3) {
                const password = await Api.onSudoRequired({ incorrect: Boolean(result.incorrect_password) });
                if (password === null) {
                    return { success: false, cancelled: true, error: t('error_auth_cancelled') };
                }
                sudoAttempts += 1;
                res = await doFetch({ ...data, sudo_password: password });
                result = await res.json();
            }
            if (res.status === 401 && result.requires_password && !result.error) {
                result = { ...result, error: t('error_incorrect_password') };
            }

            // A 401 that is not a password prompt means the token itself was
            // refused, so retrying with the same one is pointless.
            if (res.status === 401 && !result.requires_password && Api.onUnauthorized) {
                Api.onUnauthorized();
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
            const res = await fetch(`${API_BASE}${endpoint}`, {
                headers: { 'Authorization': `Bearer ${API_TOKEN}` }
            });
            if (res.status === 401 && Api.onUnauthorized) {
                Api.onUnauthorized();
            }
            return await res.json();
        } catch (err) {
            console.error(`[API Error] ${endpoint}:`, err);
            return { success: false, error: err.message };
        }
    },

    delete: async (endpoint, data) => {
        try {
            const res = await fetch(`${API_BASE}${endpoint}`, {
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
