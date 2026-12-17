const http = require("http");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
const finalConfig = withNativeWind(config, { input: "./src/global.css" });

function resolveProxyTarget() {
  const raw = process.env.EXPO_PUBLIC_API_URL && process.env.EXPO_PUBLIC_API_URL.trim();
  const base = raw && /^https?:\/\//i.test(raw) ? raw : "http://127.0.0.1:3000";
  const parsed = new URL(base);
  return {
    hostname: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : parsed.protocol === "https:" ? 443 : 80,
  };
}

const prevEnhance = finalConfig.server && finalConfig.server.enhanceMiddleware;

finalConfig.server = {
  ...finalConfig.server,
  enhanceMiddleware: (metroMiddleware, metroServer) => {
    const nextMiddleware = prevEnhance
      ? prevEnhance(metroMiddleware, metroServer)
      : metroMiddleware;

    return (req, res, next) => {
      const urlPath = req.url || "";
      if (urlPath === "/v1" || urlPath.startsWith("/v1/") || urlPath.startsWith("/v1?")) {
        const target = resolveProxyTarget();
        const headers = { ...req.headers, host: `${target.hostname}:${target.port}` };
        const proxyReq = http.request(
          {
            hostname: target.hostname,
            port: target.port,
            path: urlPath,
            method: req.method,
            headers,
          },
          (proxyRes) => {
            res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
            proxyRes.pipe(res, { end: true });
          }
        );

        proxyReq.on("error", (err) => {
          if (!res.headersSent) {
            res.writeHead(502, { "Content-Type": "application/json" });
          }
          res.end(
            JSON.stringify({
              data: null,
              error: {
                code: "GATEWAY_UNREACHABLE",
                message: `Unable to reach API gateway (${err.message}).`,
              },
            })
          );
        });

        req.pipe(proxyReq, { end: true });
        return;
      }

      return nextMiddleware(req, res, next);
    };
  },
};

module.exports = finalConfig;
