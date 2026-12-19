// Begins the administrator password-reset email workflow.
import { after, NextRequest, NextResponse } from "next/server"
import { connectToDatabase } from "@/lib/db/connection"
import { User } from "@/lib/db/models/User"
import { PasswordResetToken } from "@/lib/db/models/PasswordResetToken"
import { ForgotPasswordSchema } from "@/lib/db/validators/user"
import { createPasswordResetToken } from "@/lib/auth/password-reset"
import { createPasswordResetMailer } from "@/lib/email/password-reset"

export const runtime = "nodejs"

function unavailable(reason: string) {
  console.error("[Forgot Password Error]", reason)
  return NextResponse.json(
    { success: false, error: "Password reset is temporarily unavailable. Please try again later." },
    { status: 503 }
  )
}

async function deliverResetLink(
  email: string,
  resetUrl: URL,
  sendEmail: (to: string, url: string) => Promise<void>
) {
  const user = await User.findOne({
    email: email.toLowerCase(),
    isAdmin: true,
    isActive: true,
  })
  if (!user) return

  const recentRequest = await PasswordResetToken.exists({
    userId: user._id,
    createdAt: { $gt: new Date(Date.now() - 60_000) },
    usedAt: { $exists: false },
  })
  if (recentRequest) return

  const { token, tokenHash, expiresAt } = createPasswordResetToken()
  const record = await PasswordResetToken.create({
    userId: user._id,
    tokenHash,
    expiresAt,
  })
  resetUrl.searchParams.set("token", token)

  try {
    await sendEmail(user.email, resetUrl.toString())
  } catch (error) {
    // Allow a retry after SMTP failure without logging the link or credentials.
    const code = error instanceof Error && "code" in error ? error.code : "Delivery failed"
    console.error("[Password Reset Email Error]", code)
    await PasswordResetToken.deleteOne({ _id: record._id })
  }
}

export async function POST(request: NextRequest) {
  const body = ForgotPasswordSchema.safeParse(await request.json().catch(() => null))
  if (!body.success) {
    return NextResponse.json(
      { success: false, error: "Enter a valid email address." },
      { status: 400 }
    )
  }

  // Configuration errors must look the same for every address.
  const sendEmail = createPasswordResetMailer()
  if (!sendEmail) {
    return unavailable("Configure GMAIL_USER and GMAIL_APP_PASSWORD")
  }

  const production = process.env.NODE_ENV === "production"
  const baseUrl = process.env.APP_URL || (production ? null : request.nextUrl.origin)
  if (!baseUrl || !URL.canParse("/reset-password", baseUrl)) {
    return unavailable("Configure APP_URL with the application address")
  }
  const resetUrl = new URL("/reset-password", baseUrl)
  if (resetUrl.protocol !== "https:" && (production || resetUrl.protocol !== "http:")) {
    return unavailable("Use HTTPS for the production APP_URL")
  }

  try {
    await connectToDatabase()
  } catch {
    return unavailable("Could not connect to the database")
  }

  // SMTP latency must not reveal which addresses belong to active admins.
  after(async () => {
    try {
      await deliverResetLink(body.data.email, resetUrl, sendEmail)
    } catch {
      console.error("[Forgot Password Error] Could not prepare the reset email")
    }
  })

  return NextResponse.json({
    success: true,
    message: "If an active admin account exists for that email, a reset link will be sent.",
  })
}
