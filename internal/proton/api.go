package proton

import (
	"bytes"
	"context"
	"crypto/tls"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"strings"
	"time"
)

const (
	PrimaryURL = "https://vpn-api.proton.me/"
	// Spoofed App version remains the same
	SpoofedAppVersion = "5.18.1.0"
	// Real device User-Agent: Realme GT Master Edition on Android 13
	SpoofedUserAgent = "ProtonVPN/5.18.1.0 (Android 13; RMX3363)"
	XPMAppVersion    = "android-vpn@5.18.1.0-dev+play"
	XPMApiVersion    = "4"
	AcceptHeader     = "application/vnd.protonmail.v1+json"
)

// Client handles the HTTP communication with Proton's API
type Client struct {
	httpClient *http.Client
}

type dohResponse struct {
	Answer []struct {
		Data string `json:"data"`
		Type int    `json:"type"`
	} `json:"Answer"`
}

// resolveDOH bypasses the system DNS and performs resolution via DNS over HTTPS.
func resolveDOH(ctx context.Context, host string) ([]string, error) {
	// Try Cloudflare DoH via IP to bypass system DNS
	url := fmt.Sprintf("https://1.1.1.1/dns-query?name=%s&type=A", host)
	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/dns-json")

	// Use a clean client for DoH to avoid recursion
	client := &http.Client{
		Timeout: 5 * time.Second,
		Transport: &http.Transport{
			TLSClientConfig: nil,
		},
	}

	resp, err := client.Do(req)
	if err != nil {
		// Fallback to Google DoH
		url = fmt.Sprintf("https://8.8.8.8/resolve?name=%s&type=A", host)
		req, _ = http.NewRequestWithContext(ctx, "GET", url, nil)
		req.Header.Set("Accept", "application/dns-json")
		resp, err = client.Do(req)
		if err != nil {
			return nil, err
		}
	}
	defer resp.Body.Close()

	var doh dohResponse
	if err := json.NewDecoder(resp.Body).Decode(&doh); err != nil {
		return nil, err
	}

	var ips []string
	for _, ans := range doh.Answer {
		if ans.Type == 1 { // A record
			ips = append(ips, ans.Data)
		}
	}

	if len(ips) == 0 {
		return nil, fmt.Errorf("no A records found for %s via DoH", host)
	}

	return ips, nil
}

// NewClient initializes a Proton API client with a custom transport layer
// designed to bypass bot detection by mimicking an Android device's TLS fingerprint.
func NewClient() *Client {
	// Imitate Android 13 (BoringSSL) Cipher Suites
	// Go's default order is easily fingerprinted by Cloudflare.
	androidCipherSuites := []uint16{
		tls.TLS_AES_128_GCM_SHA256,
		tls.TLS_AES_256_GCM_SHA384,
		tls.TLS_CHACHA20_POLY1305_SHA256,
		tls.TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256,
		tls.TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256,
		tls.TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384,
		tls.TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384,
		tls.TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305,
		tls.TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305,
	}

	tlsConfig := &tls.Config{
		MinVersion:   tls.VersionTLS12,
		MaxVersion:   tls.VersionTLS13,
		CipherSuites: androidCipherSuites,
		// Required for SNI to work correctly when dialing by IP (from DoH)
		ServerName: "vpn-api.proton.me",
	}

	transport := &http.Transport{
		DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
			host, port, err := net.SplitHostPort(addr)
			if err != nil {
				return nil, err
			}

			if strings.HasSuffix(host, ".proton.me") || host == "proton.me" {
				ips, err := resolveDOH(ctx, host)
				if err == nil && len(ips) > 0 {
					addr = net.JoinHostPort(ips[0], port)
				}
			}

			dialer := &net.Dialer{
				Timeout: 30 * time.Second,
			}
			return dialer.DialContext(ctx, network, addr)
		},
		ForceAttemptHTTP2:     true,
		MaxIdleConns:          100,
		IdleConnTimeout:       90 * time.Second,
		TLSHandshakeTimeout:   10 * time.Second,
		ExpectContinueTimeout: 1 * time.Second,
		TLSClientConfig:       tlsConfig,
	}

	return &Client{
		httpClient: &http.Client{
			Transport: transport,
			Timeout:   30 * time.Second,
		},
	}
}

// LoginResponse represents the payload returned after a successful login
type LoginResponse struct {
	Code         int      `json:"Code"`
	AccessToken  string   `json:"AccessToken"`
	RefreshToken string   `json:"RefreshToken"`
	SessionID    string   `json:"UID"`
	UserID       string   `json:"UserID"`
	Scopes       []string `json:"Scopes"`
	Error        string   `json:"Error"`
	Details      struct {
		WebUrl string `json:"WebUrl"`
	} `json:"Details"`
}

// AnonSessionResponse represents the temporary session
type AnonSessionResponse struct {
	Code        int    `json:"Code"`
	AccessToken string `json:"AccessToken"`
	SessionID   string `json:"UID"`
}

// GetHTTPClient returns the underlying HTTP client
func (c *Client) GetHTTPClient() *http.Client {
	return c.httpClient
}

// LoginAnonymous handles the two-phase guest login process
func (c *Client) LoginAnonymous(captchaToken string) (*LoginResponse, error) {
	challenge := buildChallengePayload()

	// Phase 1: Create Anonymous Session
	anonSession, err := c.createAnonymousSession(challenge, captchaToken)
	if err != nil {
		return nil, fmt.Errorf("failed to create anonymous session: %w", err)
	}

	fmt.Printf("[DEBUG] Phase 1 Success: UID=%s\n", anonSession.SessionID)

	// Phase 2: Perform LoginLess (Upgrade to credentialless)
	resp, err := c.performLoginLess(anonSession.AccessToken, anonSession.SessionID, challenge, captchaToken)
	if err != nil {
		return nil, fmt.Errorf("failed to upgrade to credentialless session: %w", err)
	}

	if resp.Code == 9001 {
		return nil, fmt.Errorf("CAPTCHA_REQUIRED:%s:%s", anonSession.SessionID, resp.Details.WebUrl)
	}

	if resp.Code != 1000 {
		return nil, fmt.Errorf("guest login failed with code %d: %s", resp.Code, resp.Error)
	}

	return resp, nil
}

func (c *Client) createAnonymousSession(payload interface{}, captchaToken string) (*AnonSessionResponse, error) {
	url := PrimaryURL + "auth/v4/sessions"

	reqBody, _ := json.Marshal(payload)
	req, _ := http.NewRequest("POST", url, bytes.NewBuffer(reqBody))
	c.setHeaders(req, "")

	if captchaToken != "" {
		req.Header.Set("x-pm-human-verification-token", captchaToken)
		req.Header.Set("x-pm-human-verification-token-type", "captcha")
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("auth/v4/sessions error %d: %s", resp.StatusCode, string(body))
	}

	var res AnonSessionResponse
	if err := json.Unmarshal(body, &res); err != nil {
		return nil, err
	}

	return &res, nil
}

func (c *Client) performLoginLess(accessToken, sessionID string, payload interface{}, captchaToken string) (*LoginResponse, error) {
	url := PrimaryURL + "auth/v4/credentialless"

	reqBody, _ := json.Marshal(payload)
	req, _ := http.NewRequest("POST", url, bytes.NewBuffer(reqBody))

	c.setHeaders(req, accessToken)
	req.Header.Set("x-pm-uid", sessionID)

	if captchaToken != "" {
		req.Header.Set("x-pm-human-verification-token", captchaToken)
		req.Header.Set("x-pm-human-verification-token-type", "captcha")
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)

	var res LoginResponse
	json.Unmarshal(body, &res)

	return &res, nil
}

func (c *Client) setHeaders(req *http.Request, accessToken string) {
	// Apply the spoofed User-Agent that perfectly matches our hardware payload
	req.Header.Set("User-Agent", SpoofedUserAgent)
	req.Header.Set("x-pm-appversion", XPMAppVersion)
	req.Header.Set("x-pm-apiversion", XPMApiVersion)
	req.Header.Set("Accept", AcceptHeader)
	req.Header.Set("Content-Type", "application/json")
	if accessToken != "" {
		req.Header.Set("Authorization", "Bearer "+accessToken)
	}
}

// buildChallengePayload constructs the device telemetry payload.
// We are mimicking a Realme GT Master Edition (RMX3363) to bypass emulator checks.
func buildChallengePayload() map[string]interface{} {
	return map[string]interface{}{
		"Payload": map[string]interface{}{
			"vpn-android-v4-challenge-0": map[string]interface{}{
				"type":                 "me.proton.core.challenge.data.frame.ChallengeFrame.Device",
				"v":                    SpoofedAppVersion,
				"appLang":              "ru", // Set to match a typical user from the CIS region
				"timezone":             "Europe/Moscow",
				// deviceName is often a Java String.hashCode().
				// The hashcode for "RMX3363" is approximately -2038031201
				"deviceName":           -2038031201,
				"regionCode":           "RU",
				// getTimezoneOffset() in JS returns -180 for UTC+3 (Moscow)
				"timezoneOffset":       -180,
				"isJailbreak":          false,
				"preferredContentSize": "1.0",
				// Realistic storage size for a 256GB phone (Total available user space in GB)
				"storageCapacity":      226.43128967285156,
				"isDarkmodeOn":         true,
				// Including a Chinese/BBK specific keyboard adds massive realism to the fingerprint
				"keyboards":            []string{"com.google.android.inputmethod.latin", "com.google.android.tts", "com.emoji.keyboard.touchpal.vivo"},
			},
		},
	}
}