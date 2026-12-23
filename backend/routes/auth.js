import { Router } from 'express';
import { and, eq } from 'drizzle-orm';
import { db, schema, id } from '../db/index.js';
import {
  hashPassword, verifyPassword, passwordProblems, createSessionToken, randomToken,
  permissionsFor, audit, rateLimit, createCode,
} from '../lib/auth.js';
import { wrap, bad, text, email } from '../lib/util.js';
import { sendMail, emailTemplate } from '../lib/mail.js';

const router = Router();
const { users, members, emailVerificationTokens, passwordResetTokens } = schema;
const isProd = process.env.NODE_ENV === 'production';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = (maxAge) => ({ httpOnly: true, sameSite: 'lax', secure: isProd, path: '/', maxAge });

function startSession(res, user) {
  const token = createSessionToken(user);
  res.cookie('risy_session', token, cookieOptions(SESSION_MS));
  const csrf = randomToken(18);
  res.cookie('risy_csrf', csrf, { ...cookieOptions(SESSION_MS), httpOnly: false });
  return { csrf, token };
}

async function publicUser(user) {
  const member = (await db.select().from(members).where(eq(members.userId, user.id)))[0];
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    isEmailVerified: !!user.isEmailVerified,
    permissions: await permissionsFor(user.role),
    memberId: member?.id || null,
    memberNo: member?.memberNo || null,
    hasMemberProfile: !!member,
  };
}

router.post(
  '/login',
  rateLimit({ windowMs: 10 * 60_000, max: 12, message: 'Too many sign-in attempts. Wait 10 minutes.' }),
  wrap(async (req, res) => {
    const userEmail = email(req.body.email);
    const password = text(req.body.password, { max: 200, field: 'Password', required: true });
    const user = (await db.select().from(users).where(eq(users.email, userEmail)))[0];
    // Same answer for an unknown address and a wrong password.
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Email or password is not correct.' });
    }
    if (user.status !== 'active') return res.status(403).json({ error: 'This account is suspended. Contact an administrator.' });

    await db.update(users).set({ lastLoginAt: new Date().toISOString() }).where(eq(users.id, user.id));
    const { csrf, token } = startSession(res, user);
    audit({ ...req, user }, 'auth.login', 'user', user.id);
    res.json({ user: await publicUser(user), csrf, token });
  }),
);

router.post(
  '/register',
  rateLimit({ windowMs: 60 * 60_000, max: 8, message: 'Too many sign-up attempts. Try again later.' }),
  wrap(async (req, res) => {
    const name = text(req.body.name, { max: 120, field: 'Full name', required: true });
    const userEmail = email(req.body.email);
    const password = text(req.body.password, { max: 200, field: 'Password', required: true });

    const problems = passwordProblems(password);
    if (problems.length) throw bad(`Password needs ${problems.join(', ')}.`);
    if ((await db.select({ id: users.id }).from(users).where(eq(users.email, userEmail)))[0]) {
      throw bad('An account with this email already exists. Sign in instead.');
    }

    const userId = id();
    await db.insert(users).values({ id: userId, email: userEmail, passwordHash: hashPassword(password), name, role: 'member' });

    // A member record with this email is linked only after the address is verified
    // (see /verify-email-token). Without one, create a pending record.
    const existing = (await db.select().from(members).where(eq(members.publicEmail, userEmail)))[0];
    if (!existing || existing.userId) {
      const memberNo = await createCode('RISY-M-', members, members.memberNo);
      await db.insert(members).values({
        id: id(),
        memberNo,
        userId,
        fullName: name,
        publicEmail: userEmail,
        emailPublic: false,
        joinedOn: new Date().toISOString().slice(0, 10),
        category: 'general',
        status: 'pending',
        cardToken: randomToken(16),
      });
    }

    const user = (await db.select().from(users).where(eq(users.id, userId)))[0];

    // Queue a verification email (best-effort; never fails registration).
    try {
      await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.userId, userId));
      const verifyToken = randomToken(18);
      await db.insert(emailVerificationTokens).values({
        id: id(),
        userId,
        token: verifyToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      });
      const verifyUrl = `${process.env.PUBLIC_URL || 'http://127.0.0.1:3000'}/verify-email?token=${verifyToken}&email=${encodeURIComponent(userEmail)}`;
      await sendMail({
        to: userEmail,
        subject: 'Verify your RisyLab email',
        category: 'email_verification',
        body: emailTemplate('Verify your email', [
          `Hello ${name},`,
          'Welcome to RisyLab. Please verify your email address to unlock your member profile.',
        ], { label: 'Verify email', url: verifyUrl }),
      });
    } catch (err) {
      console.error('[auth] verification email failed', err?.message);
    }

    const { csrf, token } = startSession(res, user);
    audit({ ...req, user }, 'auth.register', 'user', userId);
    res.status(201).json({ user: await publicUser(user), csrf, token });
  }),
);

router.post('/logout', wrap(async (req, res) => {
  res.clearCookie('risy_session', { path: '/' });
  res.clearCookie('risy_csrf', { path: '/' });
  if (req.user) audit(req, 'auth.logout', 'user', req.user.id);
  res.json({ ok: true });
}));

router.get('/me', wrap(async (req, res) => {
  if (!req.user) return res.json({ user: null });
  res.json({ user: await publicUser(req.user), csrf: req.cookies?.risy_csrf || null });
}));

router.patch('/me', wrap(async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
  const name = text(req.body.name, { max: 120, field: 'Name', required: true });
  await db.update(users).set({ name, updatedAt: new Date().toISOString() }).where(eq(users.id, req.user.id));
  const member = (await db.select().from(members).where(eq(members.userId, req.user.id)))[0];
  if (member) await db.update(members).set({ fullName: name }).where(eq(members.id, member.id));
  res.json({ user: await publicUser((await db.select().from(users).where(eq(users.id, req.user.id)))[0]) });
}));

router.post('/change-password', wrap(async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
  const current = text(req.body.current, { max: 200, field: 'Current password', required: true });
  const next = text(req.body.next, { max: 200, field: 'New password', required: true });
  if (!verifyPassword(current, req.user.passwordHash)) throw bad('Current password is not correct.');
  const problems = passwordProblems(next);
  if (problems.length) throw bad(`Password needs ${problems.join(', ')}.`);

  await db.update(users)
    .set({
      passwordHash: hashPassword(next),
      tokenVersion: req.user.tokenVersion + 1,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(users.id, req.user.id))
    ;

  const user = (await db.select().from(users).where(eq(users.id, req.user.id)))[0];
  const { token } = startSession(res, user);
  audit(req, 'auth.password', 'user', req.user.id);
  res.json({ ok: true, user: await publicUser(user), token });
}));

router.post('/forgot-password', rateLimit({ windowMs: 15 * 60_000, max: 5, message: 'Too many requests. Try again later.' }), wrap(async (req, res) => {
  const userEmail = email(req.body.email);
  const user = (await db.select().from(users).where(eq(users.email, userEmail)))[0];
  if (user) {
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id));
    const resetToken = randomToken(24);
    await db.insert(passwordResetTokens).values({
      id: id(),
      userId: user.id,
      token: resetToken,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    });
    const resetUrl = `${process.env.PUBLIC_URL || 'http://127.0.0.1:3000'}/reset-password?token=${resetToken}&email=${encodeURIComponent(userEmail)}`;
    await sendMail({
      to: userEmail,
      subject: 'Reset your RisyLab password',
      category: 'password_reset',
      body: emailTemplate('Reset your password', [
        `Hello ${user.name},`,
        'We received a request to reset your password. The link expires in one hour.',
        'If you did not request this, you can safely ignore this email.',
      ], { label: 'Reset password', url: resetUrl }),
    });
  }
  // Generic answer so we do not reveal whether the email exists.
  res.json({ ok: true, message: 'If that email is registered, a reset link has been sent.' });
}));

router.post('/reset-password', wrap(async (req, res) => {
  const userEmail = email(req.body.email);
  const token = text(req.body.token, { max: 200, field: 'Token', required: true });
  const newPassword = text(req.body.newPassword || req.body.password, { max: 200, field: 'New password', required: true });
  const problems = passwordProblems(newPassword);
  if (problems.length) throw bad(`Password needs ${problems.join(', ')}.`);

  const user = (await db.select().from(users).where(eq(users.email, userEmail)))[0];
  if (!user) throw bad('Invalid or expired reset link.');

  const row = (await db.select().from(passwordResetTokens)
    .where(and(eq(passwordResetTokens.userId, user.id), eq(passwordResetTokens.token, token))))[0];
  if (!row) throw bad('Invalid or expired reset link.');
  if (new Date(row.expiresAt).getTime() < Date.now()) {
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.id, row.id));
    throw bad('This reset link has expired. Request a new one.');
  }

  await db.update(users).set({
    passwordHash: hashPassword(newPassword),
    tokenVersion: user.tokenVersion + 1,
    updatedAt: new Date().toISOString(),
  }).where(eq(users.id, user.id));

  await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id));
  audit({ ...req, user }, 'auth.password_reset', 'user', user.id);
  res.json({ ok: true, message: 'Password reset successful. You can now sign in.' });
}));

router.post('/send-verification-email', wrap(async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
  const user = (await db.select().from(users).where(eq(users.id, req.user.id)))[0];
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (user.isEmailVerified) return res.json({ ok: true, message: 'Email is already verified.' });

  await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.userId, user.id));
  const verifyToken = randomToken(18);
  await db.insert(emailVerificationTokens).values({
    id: id(),
    userId: user.id,
    token: verifyToken,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  });
  const verifyUrl = `${process.env.PUBLIC_URL || 'http://127.0.0.1:3000'}/verify-email?token=${verifyToken}&email=${encodeURIComponent(user.email)}`;
  await sendMail({
    to: user.email,
    subject: 'Verify your RisyLab email',
    category: 'email_verification',
    body: emailTemplate('Verify your email', [
      `Hello ${user.name},`,
      'Please verify your email address to unlock your member profile.',
    ], { label: 'Verify email', url: verifyUrl }),
  });
  res.json({ ok: true, message: 'Verification email sent.' });
}));

router.post('/verify-email-token', wrap(async (req, res) => {
  const userEmail = email(req.body.email);
  const token = text(req.body.token, { max: 200, field: 'Token', required: true });
  const user = (await db.select().from(users).where(eq(users.email, userEmail)))[0];
  if (!user) throw bad('Invalid verification link.');

  const row = (await db.select().from(emailVerificationTokens)
    .where(and(eq(emailVerificationTokens.userId, user.id), eq(emailVerificationTokens.token, token))))[0];
  if (!row) throw bad('Invalid verification link.');
  if (new Date(row.expiresAt).getTime() < Date.now()) {
    // Keep the expired token row so the account is not treated as "legacy"
    // and auto-verified by ensureTables().
    throw bad('This verification link has expired. Request a new one.');
  }

  await db.update(users).set({ isEmailVerified: 1, updatedAt: new Date().toISOString() }).where(eq(users.id, user.id));
  const match = (await db.select().from(members).where(eq(members.publicEmail, user.email)))[0];
  if (match && !match.userId) {
    await db.update(members).set({ userId: user.id }).where(eq(members.id, match.id));
    await db.update(users).set({ name: match.fullName }).where(eq(users.id, user.id));
  }
  await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.userId, user.id));
  audit({ ...req, user }, 'auth.email_verified', 'user', user.id);
  res.json({ ok: true, message: 'Email verified successfully.' });
}));

router.get('/verify-email', wrap(async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
  const user = (await db.select().from(users).where(eq(users.id, req.user.id)))[0];
  res.json({ isEmailVerified: !!user?.isEmailVerified });
}));

export default router;
