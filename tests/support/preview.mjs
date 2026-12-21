import { readFileSync } from "node:fs";
import { preview } from "vite";

export default async function setupPreview({ projects }) {
  const { hostname, port } = new URL(projects[0].use.baseURL);
  const dist = new URL("../../dist/", import.meta.url);
  const [rule, ...lines] = readFileSync(new URL("_headers", dist), "utf8").trimEnd().split(/\r?\n/);
  if (rule !== "/*") throw new Error("Expected one site-wide Netlify header rule.");

  const headers = Object.fromEntries(lines.map((line) => {
    const [, name, value] = /^ {2}([\w-]+): (.+)$/.exec(line) ?? [];
    if (!name) throw new Error(`Invalid Netlify header line: ${line}`);
    return [name, value];
  }));

  const server = await preview({
    preview: { host: hostname, port: Number(port), strictPort: true, headers },
    plugins: [{
      name: "test-custom-404",
      configurePreviewServer(server) {
        // Serve the production error document at a nested URL without changing the address.
        server.middlewares.use("/missing/csp-check", (_request, response) => {
          response.writeHead(404, { ...headers, "Content-Type": "text/html; charset=utf-8" });
          response.end(readFileSync(new URL("404.html", dist)));
        });
      }
    }]
  });

  return () => server.close();
}
