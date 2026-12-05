/**
 * Array Box Configuration
 * 
 * BACKEND_URL is the production tunnel URL (used on arraybox.dev).
 * 
 * For local development, config.local.js (gitignored) overrides this to null
 * so requests go to localhost ports instead. To set up local dev:
 *   Create config.local.js with:
 *       ArrayBoxConfig.BACKEND_URL = null;
 */

const ArrayBoxConfig = {
    // Browser Dyalog is the default. Set to 'server' in config.local.js to use
    // the existing hosted/local APL service instead.
    APL_RUNTIME: 'browser',
    BACKEND_URL: 'https://ancient-fails-benz-marina.trycloudflare.com',
    
    // Example configurations:
    // BACKEND_URL: 'https://arraybox.your-domain.com',     // Custom domain with Cloudflare Tunnel
    // BACKEND_URL: 'https://abc123.trycloudflare.com',     // Quick Cloudflare Tunnel
    // BACKEND_URL: 'https://xyz789.ngrok-free.app',        // ngrok free tier
    
    // Internal: Get the effective backend URL
    getBackendUrl() {
        if (this.BACKEND_URL) {
            // Remove trailing slash if present
            return this.BACKEND_URL.replace(/\/$/, '');
        }
        // Local development: use direct localhost URLs
        return null;
    },
    
    // Get URL for a specific service
    getServiceUrl(service) {
        const backendUrl = this.getBackendUrl();
        
        if (backendUrl) {
            // Production: use API gateway routes
            // Note: image is special - the gateway route is /api/image but we call /image/vertical
            // So we return /api which becomes /api/image/vertical
            const routes = {
                apl: `${backendUrl}/api/apl`,
                log: `${backendUrl}/api/log`,
                permalink: `${backendUrl}/api`,  // Becomes /api/p when /p is appended
                image: `${backendUrl}/api`        // Becomes /api/image when /image/vertical is appended
            };
            return routes[service] || backendUrl;
        }
        
        // Local development: use direct ports
        const localPorts = {
            apl: 'http://localhost:8081',
            log: 'http://localhost:8082',
            permalink: 'http://localhost:8084',
            image: 'http://localhost:8084'
        };
        return localPorts[service];
    },
    
    // Check if we're in remote/production mode
    isRemote() {
        return this.BACKEND_URL !== null;
    }
};

// Make available globally
window.ArrayBoxConfig = ArrayBoxConfig;
