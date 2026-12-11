/**
 * Creates the first administrator. Run it as:
 *
 *   npm run seed:admin --workspace server
 *
 * Reads ADMIN_EMAIL and ADMIN_PASSWORD from server/.env, or asks for them when
 * they are missing. Refuses weak passwords, refuses to create a second
 * administrator unless --force is passed, and never prints the password.
 */
import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { connectToDatabase, disconnectFromDatabase } from '../config/database';
import { checkPasswordStrength, hashPassword } from '../modules/auth/password.service';
import {
  countAdministrators,
  createUser,
  findByEmailWithSecret,
  setPasswordHash,
} from '../modules/users/user.service';

const force = process.argv.includes('--force');

async function prompt(question: string, hidden = false): Promise<string> {
  const rl = createInterface({ input: stdin, output: stdout });

  if (!hidden) {
    const answer = await rl.question(question);
    rl.close();
    return answer.trim();
  }

  // Minimal masking: the value is not echoed while typing.
  stdout.write(question);
  const input = stdin as NodeJS.ReadStream & { isTTY?: boolean };
  if (input.isTTY) input.setRawMode(true);

  let value = '';
  return new Promise<string>((resolve) => {
    const onData = (chunk: Buffer) => {
      const char = chunk.toString('utf8');
      if (char === '\n' || char === '\r' || char === '\u0004') {
        if (input.isTTY) input.setRawMode(false);
        stdin.off('data', onData);
        stdout.write('\n');
        rl.close();
        resolve(value);
        return;
      }
      if (char === '\u0003') {
        stdout.write('\n');
        process.exit(1);
      }
      if (char === '\u007f') {
        value = value.slice(0, -1);
        return;
      }
      value += char;
    };
    stdin.on('data', onData);
  });
}

async function main(): Promise<void> {
  await connectToDatabase();

  const existingAdmins = await countAdministrators();
  if (existingAdmins > 0 && !force) {
    process.stdout.write(
      [
        `An administrator already exists (${existingAdmins}).`,
        'Run again with --force to reset that account password instead.',
        '',
      ].join('\n'),
    );
    await disconnectFromDatabase();
    return;
  }

  const email = (process.env.ADMIN_EMAIL?.trim() || (await prompt('Administrator email: '))).toLowerCase();
  const password = process.env.ADMIN_PASSWORD || (await prompt('Administrator password: ', true));

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(`"${email}" is not a valid email address`);
  }

  const problems = checkPasswordStrength(password);
  if (problems.length > 0) {
    throw new Error(
      ['The password was rejected:', ...problems.map((problem) => `  - ${problem.message}`)].join('\n'),
    );
  }

  const passwordHash = await hashPassword(password);
  const existing = await findByEmailWithSecret(email);

  if (existing) {
    await setPasswordHash(existing._id.toString(), passwordHash);
    process.stdout.write(`Password reset for ${email}. Every existing session has been ended.\n`);
  } else {
    await createUser({ name: 'Administrator', email, passwordHash, role: 'admin' });
    process.stdout.write(`Administrator created for ${email}.\n`);
  }

  await disconnectFromDatabase();
}

main().catch(async (error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  await disconnectFromDatabase().catch(() => undefined);
  process.exit(1);
});
