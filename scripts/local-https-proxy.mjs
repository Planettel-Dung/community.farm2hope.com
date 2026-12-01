import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:https";

const certificatePath = process.env.LOCAL_HTTPS_PFX_PATH;
const certificatePassword = process.env.LOCAL_HTTPS_PFX_PASSWORD;

if (!certificatePath || !certificatePassword) {
  throw new Error(
    "Run scripts/setup-local-https.ps1 before starting the local HTTPS proxy.",
  );
}

const server = createServer(
  {
    pfx: readFileSync(certificatePath),
    passphrase: certificatePassword,
  },
  (request, response) => {
    const forwardedHost = request.headers.host ?? "localhost:3443";
    const headers = {
      ...request.headers,
      host: "localhost:3000",
      "x-forwarded-host": forwardedHost,
      "x-forwarded-proto": "https",
    };

    const upstream = httpRequest(
      {
        hostname: "127.0.0.1",
        port: 3000,
        path: request.url,
        method: request.method,
        headers,
      },
      (upstreamResponse) => {
        response.writeHead(
          upstreamResponse.statusCode ?? 502,
          upstreamResponse.headers,
        );
        upstreamResponse.pipe(response);
      },
    );

    upstream.on("error", (error) => {
      console.error("Local HTTPS proxy could not reach Next.js:", error.message);
      if (!response.headersSent) {
        response.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
        response.end("Next.js is unavailable on localhost:3000.");
      } else {
        response.destroy(error);
      }
    });

    request.pipe(upstream);
  },
);

server.on("error", (error) => {
  console.error("Local HTTPS proxy failed:", error.message);
  process.exitCode = 1;
});

server.listen(3443, "127.0.0.1", () => {
  console.info("Local HTTPS proxy available at https://localhost:3443");
});
