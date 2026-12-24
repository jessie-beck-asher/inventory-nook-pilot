import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import * as authSchema from "../server/database/auth-schema.ts";

/**
 * Adds a person who can sign in. Run by `pnpm user:create` (local) or `pnpm user:create:staging`.
 * DB_TARGET: Set to "staging" by the staging command. Without it, the local database is used.
 * Both addresses come from .env, which the command loads.
 */
const target = process.env.DB_TARGET === "staging" ? "staging" : "local";
const databaseUrl =
  target === "staging"
    ? process.env.STAGING_DATABASE_URL
    : process.env.NUXT_DATABASE_URL;

if (!databaseUrl) {
  console.error(`No ${target} database address in .env.`);
  process.exit(1);
}

/**
 * Asks questions in the terminal. While `hidden` is true, typing doesn't show, so passwords stay off the screen.
 * question: Shown questions go through the terminal itself, so redrawing the line as you type keeps the question.
 * Hidden questions are written straight to the screen, since the terminal's own output is muted for them.
 * Passwords come back exactly as typed, spaces included, so they match what's typed at sign-in.
 */
let hidden = false;
const screen = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output: screen, terminal: true });

async function ask(question: string, hide = false) {
  if (!hide) {
    return (await terminal.question(question)).trim();
  }
  process.stdout.write(question);
  hidden = true;
  const answer = await terminal.question("");
  hidden = false;
  process.stdout.write("\n");
  return answer;
}

/**
 * Better Auth, set up just for this command, so it scrambles the password and saves the rows the way sign-in expects.
 * secret, baseURL: Placeholders. This command never signs anyone in or answers a web request, so neither is used.
 * autoSignIn: Off, so no session is made for the new person.
 */
const database = drizzle(databaseUrl);
const auth = betterAuth({
  secret: randomBytes(32).toString("base64"),
  baseURL: "http://localhost",
  database: drizzleAdapter(database, { provider: "pg", schema: authSchema }),
  emailAndPassword: { enabled: true, autoSignIn: false },
});

console.log(`Adding a person to the ${target} database.`);
const name = await ask("Name: ");
const email = await ask("Email: ");
const password = await ask("Password (at least 8 characters): ", true);
const passwordAgain = await ask("Password again: ", true);
terminal.close();

if (password !== passwordAgain) {
  console.error("The passwords don't match. Nothing was added.");
  process.exit(1);
}

/**
 * Stops if the email already has an account. Better Auth would quietly skip it and still report success,
 * so a stranger can't use sign-up to find out who has an account. Emails are saved in lowercase.
 */
const [existing] = await database
  .select({ id: authSchema.user.id })
  .from(authSchema.user)
  .where(eq(authSchema.user.email, email.toLowerCase()));
if (existing) {
  console.error(`${email} already has an account. Nothing was added.`);
  process.exit(1);
}

/**
 * Saves the person, or explains why not. Better Auth checks the email and the password length.
 */
try {
  await auth.api.signUpEmail({ body: { name, email, password } });
  console.log(`Added ${email}. They can sign in now.`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Nothing was added: ${message}`);
  process.exit(1);
}
