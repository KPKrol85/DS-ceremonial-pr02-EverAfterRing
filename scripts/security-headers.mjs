import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { htmlPages } from "./html-shell.mjs";

// Match comments, raw-text blocks and other tags as whole units so their contents and
// quoted attribute values cannot be mistaken for script tags.
const htmlTokenPattern = /<!--[\s\S]*?-->|<(script|style|title|textarea)(?=[\s/>])((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/\1\s*>|<[a-z][\w:-]*(?=[\s/>])(?:"[^"]*"|'[^']*'|[^>"'])*>/gi;
const attributePattern = /([^\s/="'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60]+)))?/g;
const javaScriptType = /^(?:(?:application|text)\/(?:x-)?(?:java|ecma)script|text\/(?:javascript1\.[0-5]|jscript|livescript))$/i;

const inlineScriptHashes = (html) => {
  const hashes = [];

  // HTML input normalizes CRLF and CR to LF before the browser hashes a script.
  for (const [, tag, attributes, body] of html.replace(/\r\n?/g, "\n").matchAll(htmlTokenPattern)) {
    if (tag?.toLowerCase() !== "script") continue;

    const entries = [...attributes.matchAll(attributePattern)].map(
      ([, name, doubleQuoted, singleQuoted, unquoted]) => [
        name.toLowerCase(), doubleQuoted ?? singleQuoted ?? unquoted ?? ""
      ]
    );
    const script = new Map(entries.reverse());
    const type = script.get("type")?.trim().toLowerCase() ?? "";

    // Data blocks such as JSON-LD do not need a script-src hash.
    if (script.has("src") || (type && !javaScriptType.test(type) &&
      !["module", "importmap", "speculationrules"].includes(type))) continue;

    hashes.push(`'sha256-${createHash("sha256").update(body).digest("base64")}'`);
  }

  return hashes;
};

export const writeSecurityHeaders = (outDir) => {
  const hashes = new Set(htmlPages.flatMap((page) =>
    inlineScriptHashes(readFileSync(path.join(outDir, page), "utf8"))
  ));
  const policy = [
    "default-src 'none'",
    ["script-src 'self'", ...[...hashes].sort()].join(" "),
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
    "worker-src 'none'"
  ];

  const headers = [
    "/*",
    `  Content-Security-Policy: ${policy.join("; ")}`,
    "  X-Content-Type-Options: nosniff",
    "  X-Frame-Options: DENY",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=(), display-capture=(), payment=(), usb=(), fullscreen=(self)",
    ""
  ];
  writeFileSync(path.join(outDir, "_headers"), headers.join("\n"), "utf8");
};
