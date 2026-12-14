import nodemailer from 'nodemailer';
import { env, isProduction } from '../config/env';

const transport = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })
  : null;

/** Sends plain-text email. A delivery failure is logged and never breaks the request that caused it. */
export async function sendEmail(message: { to: string; subject: string; text: string; replyTo?: string }) {
  if (!message.to) return;
  if (!transport) {
    if (isProduction) console.warn('Email not sent: SMTP is not configured.');
    else if (env.NODE_ENV === 'development') console.log(`\n--- Email to ${message.to} ---\n${message.subject}\n\n${message.text}\n---\n`);
    return;
  }
  try {
    await transport.sendMail({ from: env.MAIL_FROM, ...message });
  } catch (error) {
    console.error('Email could not be sent:', error);
  }
}
