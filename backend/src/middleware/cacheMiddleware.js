const NodeCache = require('node-cache');

// Standard TTL of 5 minutes for general API requests
const cache = new NodeCache({ stdTTL: 300, checkperiod: 320 });

/**
 * Middleware to intercept and serve cached responses based on OrgId + Route
 */
const cacheMiddleware = (req, res, next) => {
    // Only fetch GET requests
    if (req.method !== 'GET') {
        return next();
    }

    const orgId = req.user?.orgId;
    if (!orgId) {
        return next();
    }

    // Isolate by Org + Specific Route path (incl queries)
    const key = `${orgId}-${req.originalUrl}`;
    const cachedResponse = cache.get(key);

    if (cachedResponse) {
        console.log(`[CACHE HIT] Delivering fast response for: ${key}`);
        return res.json(cachedResponse);
    } else {
        // Cache Miss: Override res.json to store the payload before sending
        console.log(`[CACHE MISS] Fetching fresh data for: ${key}`);
        const originalJson = res.json;
        res.json = (body) => {
            cache.set(key, body);
            originalJson.call(res, body);
        };
        next();
    }
};

/**
 * Utility to forcefully clear all cache keys pertaining to a specific Organization
 * E.g., Invoke after a POST/PUT/DELETE to ensure the next GET is fresh!
 */
const clearOrgCache = (orgId) => {
    const allKeys = cache.keys();
    const orgKeys = allKeys.filter(key => key.startsWith(`${orgId}-`));

    if (orgKeys.length > 0) {
        cache.del(orgKeys);
        console.log(`[CACHE CLEARED] Removed ${orgKeys.length} stale entries for Org: ${orgId}`);
    }
};

module.exports = {
    cacheMiddleware,
    clearOrgCache
};
