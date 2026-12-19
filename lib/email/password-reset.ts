// Sends administrator password-reset messages through Gmail SMTP.
import nodemailer from "nodemailer"
import { PASSWORD_RESET_TOKEN_TTL_MINUTES } from "@/lib/auth/password-reset"

export function createPasswordResetMailer() {
  const user = process.env.GMAIL_USER?.trim()
  // Google displays app passwords in groups of four characters.
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "")
  if (!user || !pass) return null

  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  })

  return async function sendAdminPasswordResetEmail(to: string, resetUrl: string) {
    const instructions = `This link expires in ${PASSWORD_RESET_TOKEN_TTL_MINUTES} minutes and works once. If you didn't request a reset, you can ignore this email.`
    await transport.sendMail({
      from: { name: "Supply and Service Copilot Ltd", address: user },
      to,
      subject: "Reset your admin password",
      text: `Reset your Supply and Service Copilot Ltd admin password:\n\n${resetUrl}\n\n${instructions}`,
      html: `
        <p>We received a request to reset your Supply and Service Copilot Ltd admin password.</p>
        <p><a href="${resetUrl}">Reset your admin password</a></p>
        <p>${instructions}</p>
      `,
    })
  }
}
