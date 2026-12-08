/**
 * ============================================================================
 * BLOGVERSE - ENVIRONMENT & API CONFIGURATION (config.js)
 * Automatically resolves API_BASE_URL for both local development and
 * production deployment (e.g., Render unified service or decoupled hosting).
 * ============================================================================
 */
(function () {
  if (window.API_BASE_URL) return;

  // Allow explicit override via <meta name="api-base-url" content="https://..." />
  var metaApi = document.querySelector('meta[name="api-base-url"]');
  if (metaApi && metaApi.getAttribute('content')) {
    window.API_BASE_URL = metaApi.getAttribute('content').trim().replace(/\/+$/, '');
    return;
  }

  var protocol = window.location.protocol;
  var hostname = window.location.hostname;
  var port = window.location.port;

  // Local static servers (e.g. :8080, :5500, file://) connect to local Express backend on :5000
  if (
    protocol === 'file:' ||
    ((hostname === 'localhost' || hostname === '127.0.0.1') && port !== '5000')
  ) {
    window.API_BASE_URL = 'http://localhost:5000/api';
  } else {
    // Production unified hosting or Express-served local :5000 uses same-origin /api
    window.API_BASE_URL = window.location.origin + '/api';
  }
})();
