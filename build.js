#!/usr/bin/env node
/* Puts index.html, style.css and game.js into one HTML file that runs offline:
   dist/pixel-survivors.html. Usage: node build.js */
const fs = require("fs");
const path = require("path");

const root = __dirname;
const outFile = path.join(root, "dist", "pixel-survivors.html");
const read = f => fs.readFileSync(path.join(root, f), "utf8");

/* Returns the page as text and writes nothing, so the tests can compare it
   with the file in dist/. */
function buildPage(){
  const css = read("style.css");
  const js  = read("game.js");
  // A function as second argument, because replace() treats "$&" and similar
  // text in a plain string as a placeholder.
  return read("index.html")
    .replace('<link rel="stylesheet" href="style.css">', () => "<style>\n" + css + "\n</style>")
    .replace('<script src="game.js"></script>', () => "<script>\n" + js + "\n</script>");
}

// Only write the file when started directly, not when a test loads this module.
if (require.main === module){
  const page = buildPage();
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, page);
  console.log("written:", path.relative(root, outFile), (Buffer.byteLength(page) / 1024).toFixed(0) + " KB");
}

module.exports = { buildPage, outFile };
