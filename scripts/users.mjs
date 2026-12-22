// Manages who can log in. There are no admin screens: run this where the
// database is, e.g. in the container:
//
//   node scripts/users.mjs list
//   node scripts/users.mjs set <username>      # add, or reset the password
//   node scripts/users.mjs delete <username>
//
// `set` reads the password from the terminal, or from stdin if piped, and logs
// that user out everywhere. `delete` also removes their MCP tokens. The app
// must have started once, so its migrations have made the tables.

import { randomBytes, scryptSync } from "node:crypto";
import readline from "node:readline";
import Database from "better-sqlite3";

const dbPath = process.env.DATABASE_PATH ?? "data/nextread.db";
const [command, username] = process.argv.slice(2);

const db = new Database(dbPath, { fileMustExist: true });
db.pragma("foreign_keys = ON");

/** Same form lib/auth.ts checks: "<salt hex>:<scrypt hex>". */
function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}

async function readPassword() {
  if (!process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    return Buffer.concat(chunks).toString("utf8").split(/\r?\n/)[0];
  }
  const ask = (prompt) =>
    new Promise((resolve) => {
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
      // Don't echo what's typed.
      rl._writeToOutput = (s) => {
        if (s.startsWith(prompt)) rl.output.write(prompt);
      };
      rl.question(prompt, (answer) => {
        rl.output.write("\n");
        rl.close();
        resolve(answer);
      });
    });
  const password = await ask("Password: ");
  if ((await ask("Again: ")) !== password) fail("The passwords don't match.");
  return password;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

switch (command) {
  case "list": {
    for (const { username } of db.prepare("SELECT username FROM users ORDER BY username").all()) {
      console.log(username);
    }
    break;
  }
  case "set": {
    if (!username) fail("Usage: node scripts/users.mjs set <username>");
    const password = await readPassword();
    if (password.length < 8) fail("Use a password of at least 8 characters.");
    const hash = hashPassword(password);
    const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
    if (existing) {
      db.transaction(() => {
        db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hash, existing.id);
        db.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id);
      })();
      console.log(`Reset the password for ${username} and logged them out everywhere.`);
    } else {
      db.prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)").run(username, hash);
      console.log(`Added ${username}.`);
    }
    break;
  }
  case "delete": {
    if (!username) fail("Usage: node scripts/users.mjs delete <username>");
    const { changes } = db.prepare("DELETE FROM users WHERE username = ?").run(username);
    if (!changes) fail(`No user called ${username}.`);
    console.log(`Deleted ${username}, their sessions and their MCP tokens.`);
    break;
  }
  default:
    fail("Usage: node scripts/users.mjs list | set <username> | delete <username>");
}
