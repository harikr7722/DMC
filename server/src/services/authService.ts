import crypto from 'node:crypto';
import { config } from '../config.js';
import { getDb } from '../db/database.js';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  nationality: string | null;
  passportNumber: string | null;
  preferredCurrency: string;
  role: 'customer' | 'admin' | 'agent';
  loyaltyPoints: number;
  createdAt: string;
}

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  nationality: string | null;
  passport_number: string | null;
  preferred_currency: string;
  role: 'customer' | 'admin' | 'agent';
  loyalty_points: number;
  created_at: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(key, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padLen = (4 - (input.length % 4)) % 4;
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  return Buffer.from(padded, 'base64').toString('utf8');
}

export interface TokenPayload {
  sub: string;
  email: string;
  role: 'customer' | 'admin' | 'agent';
  iat: number;
  exp: number;
}

export function signToken(user: Pick<AuthUser, 'id' | 'email' | 'role'>): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      iat: now,
      exp: now + config.jwtExpiresInSeconds,
    } satisfies TokenPayload)
  );
  const signature = crypto
    .createHmac('sha256', config.jwtSecret)
    .update(`${header}.${payload}`)
    .digest();
  return `${header}.${payload}.${base64UrlEncode(signature)}`;
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const expected = base64UrlEncode(
      crypto.createHmac('sha256', config.jwtSecret).update(`${header}.${payload}`).digest()
    );
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(base64UrlDecode(payload)) as TokenPayload;
    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function mapUserRow(row: UserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    nationality: row.nationality,
    passportNumber: row.passport_number,
    preferredCurrency: row.preferred_currency,
    role: row.role,
    loyaltyPoints: row.loyalty_points,
    createdAt: row.created_at,
  };
}

export function getUserById(userId: string): AuthUser | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow | undefined;
  return row ? mapUserRow(row) : null;
}

export function registerUser(input: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  nationality?: string;
}): { user: AuthUser; token: string } {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    const err = new Error('An account with this email already exists.') as Error & { status?: number };
    err.status = 409;
    throw err;
  }
  const id = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, phone, nationality, role, loyalty_points, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'customer', 250, ?, ?)`
  ).run(
    id,
    normalizedEmail,
    hashPassword(input.password),
    input.firstName.trim(),
    input.lastName.trim(),
    input.phone?.trim() ?? null,
    input.nationality?.trim() ?? null,
    now,
    now
  );
  const user = getUserById(id)!;
  return { user, token: signToken(user) };
}

export function loginUser(email: string, password: string): { user: AuthUser; token: string } {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(email.trim().toLowerCase()) as UserRow | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) {
    const err = new Error('Invalid email or password.') as Error & { status?: number };
    err.status = 401;
    throw err;
  }
  const user = mapUserRow(row);
  return { user, token: signToken(user) };
}

export function updateProfile(
  userId: string,
  input: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    nationality?: string;
    passportNumber?: string;
    preferredCurrency?: string;
  }
): AuthUser {
  const db = getDb();
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow | undefined;
  if (!current) {
    const err = new Error('User not found.') as Error & { status?: number };
    err.status = 404;
    throw err;
  }
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE users SET
      first_name = ?, last_name = ?, phone = ?, nationality = ?, passport_number = ?, preferred_currency = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    input.firstName?.trim() ?? current.first_name,
    input.lastName?.trim() ?? current.last_name,
    input.phone !== undefined ? input.phone.trim() || null : current.phone,
    input.nationality !== undefined ? input.nationality.trim() || null : current.nationality,
    input.passportNumber !== undefined ? input.passportNumber.trim() || null : current.passport_number,
    input.preferredCurrency?.toUpperCase() ?? current.preferred_currency,
    now,
    userId
  );
  return getUserById(userId)!;
}

export function createPasswordReset(email: string): { token: string | null; expiresAt: string | null } {
  const db = getDb();
  const row = db
    .prepare('SELECT id, email FROM users WHERE email = ?')
    .get(email.trim().toLowerCase()) as { id: string; email: string } | undefined;
  if (!row) {
    return { token: null, expiresAt: null };
  }
  const id = `pwr_${crypto.randomUUID().slice(0, 12)}`;
  const token = crypto.randomBytes(20).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT INTO password_resets (id, user_id, token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(id, row.id, token, expiresAt, now.toISOString());

  db.prepare(
    `INSERT INTO notifications (id, user_id, recipient, channel, template, subject, payload_json, created_at)
     VALUES (?, ?, ?, 'email', 'password_reset', ?, ?, ?)`
  ).run(
    `ntf_${crypto.randomUUID().slice(0, 12)}`,
    row.id,
    row.email,
    'Reset your Solara DMC password',
    JSON.stringify({ resetToken: token, expiresAt }),
    now.toISOString()
  );

  return { token, expiresAt };
}

export function resetPasswordWithToken(token: string, newPassword: string): void {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM password_resets WHERE token = ? AND used_at IS NULL')
    .get(token.trim()) as { id: string; user_id: string; expires_at: string } | undefined;
  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    const err = new Error('Invalid or expired reset token.') as Error & { status?: number };
    err.status = 400;
    throw err;
  }
  const now = new Date().toISOString();
  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    hashPassword(newPassword),
    now,
    row.user_id
  );
  db.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').run(now, row.id);
}
