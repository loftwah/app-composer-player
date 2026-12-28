// Loopback for the standalone card controls. Linking runs on the reviewed HTTPS origins only.
import { createServer } from "node:http";
import { render } from "./build.mjs";
const files = render();
const headers = Object.fromEntries(
  files._headers
    .toString()
    .trim()
    .split("\n")
    .slice(1)
    .map((r) => r.trim().split(": ")),
);
createServer((req, res) => {
  const key = req.url === "/" ? "index.html" : req.url.slice(1);
  if (!Object.hasOwn(files, key) || key === "_headers") {
    res.writeHead(404);
    return res.end();
  }
  const mime = {
    mjs: "text/javascript",
    json: "application/json",
    html: "text/html",
    svg: "image/svg+xml",
    css: "text/css",
  };
  res.writeHead(200, {
    ...headers,
    "Content-Type": mime[key.split(".").pop()],
  });
  res.end(files[key]);
}).listen(4892, "127.0.0.1", () => console.log("http://127.0.0.1:4892"));
