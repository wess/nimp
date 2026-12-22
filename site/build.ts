import { cp, mkdir } from "node:fs/promises";
import { join } from "node:path";

const source = import.meta.dir;
const root = join(source, "..");
const output = join(root, "build/site");
const { name, version } = await Bun.file(join(root, "package.json")).json();
const pages = [
  ["index", "Manual"],
  ["start", "Install and get started"],
  ["packages", "Dependencies and lockfiles"],
  ["workspaces", "Workspaces"],
  ["web", "Web development"],
  ["node", "Source files and tests"],
  ["tasks", "Goose tasks"],
  ["commands", "Command reference"],
  ["source", "Build from source"],
  ["troubleshooting", "Troubleshooting"],
] as const;

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function frame(title: string, content: string, base = "", home = false) {
  const brand = `<a class="brand" href="${base || "./"}"><img src="${base}assets/parcel.png" alt="" width="24" height="24">Nimp</a>`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Nimp is an npm-compatible package manager for Node.js with workspace filters, Vite commands, and Goose tasks.">
  <meta name="theme-color" content="#262137">
  <title>${escapeHtml(title)}</title>
  <link rel="icon" href="${base}assets/parcel.png">
  <link rel="stylesheet" href="${base}styles.css">
  <script defer src="${base}app.js"></script>
  ${home ? '<script defer src="scene.js"></script>' : ""}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="masthead">
    <nav class="wrap nav" aria-label="Main navigation">
      ${brand}
      <div class="navlinks">
        <a href="${base}#install">Install</a>
        <a href="${base}docs/">Docs</a>
        <a href="https://github.com/wess/nimp">GitHub</a>
      </div>
    </nav>
  </header>
  ${content}
  <footer class="footer">
    <div class="wrap">
      ${brand}
      <a href="${base}docs/">Manual</a>
      <a href="https://github.com/wess/nimp/releases">Releases</a>
      <a href="https://wess.io/goose/">Built with Goose</a>
    </div>
  </footer>
</body>
</html>`;
}

await mkdir(join(output, "docs"), { recursive: true });
const landing = await Bun.file(join(source, "index.html")).text();
await Promise.all([
  cp(join(source, "assets"), join(output, "assets"), { recursive: true }),
  ...["styles.css", "app.js", "scene.js"].map((file) => cp(join(source, file), join(output, file))),
  Bun.write(join(output, "index.html"), frame("Nimp · A package manager for Node.js",
    landing.replaceAll("{{version}}", version).replaceAll("{{name}}", escapeHtml(name)), "", true)),
  ...pages.map(async ([slug, label]) => {
    const file = `${slug}.md`;
    const markdown = await Bun.file(join(root, "docs", file)).text();
    const article = Bun.markdown.html(markdown, { headings: { ids: true } })
      .replace(/href="([a-z]+)\.md(#[^"]*)?"/g, (_, name, anchor = "") => `href="${name}.html${anchor}"`);
    const links = pages.map(([target, label]) =>
      `<a href="${target === "index" ? "./" : target + ".html"}"${target === slug ? ' aria-current="page"' : ""}>${label}</a>`);
    const content = `<main class="wrap doclayout" id="main">
  <nav class="docnav" aria-label="Manual"><p>Nimp manual</p>${links.join("")}</nav>
  <article class="article">${article}<a class="edit" href="https://github.com/wess/nimp/blob/main/docs/${file}">Edit this page on GitHub</a></article>
</main>`;
    await Bun.write(join(output, "docs", `${slug}.html`), frame(`${label} · Nimp`, content, "../"));
  }),
]);
console.log(`Built Nimp ${version} and ${pages.length} manual pages`);
