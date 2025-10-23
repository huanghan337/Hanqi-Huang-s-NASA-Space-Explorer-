# NASA Space Explorer (Robust fetch)

This package includes a `script.js` with a more robust `fetchAPODRange` implementation:
- retries range requests with exponential backoff
- falls back to per-day requests if range requests fail (to avoid 504)
- gentle delays to avoid bursting the API

Note: API key is included in `script.js` for convenience. Remove before publishing publicly.
