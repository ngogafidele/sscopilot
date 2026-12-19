"use client"

import { type FormEvent, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

export function ForgotPasswordDialog({ loginEmail }: { loginEmail: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="link" className="h-auto p-0 text-brand-strong">
          Forgot password?
        </Button>
      </DialogTrigger>
      <DialogContent className="p-6">
        <ResetRequestForm initialEmail={loginEmail.includes("@") ? loginEmail.trim() : ""} />
      </DialogContent>
    </Dialog>
  )
}

function ResetRequestForm({ initialEmail }: { initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail)
  const [pending, setPending] = useState(false)
  const [requested, setRequested] = useState(false)
  const [error, setError] = useState("")

  async function handleRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // The dialog is portaled, but React events still bubble to the login form.
    event.stopPropagation()
    const submittedEmail = email.trim()
    setPending(true)
    setError("")
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: submittedEmail }),
      })
      if (!response.ok) {
        setError(response.status === 400
          ? "Enter a valid email address."
          : "Password reset is temporarily unavailable. Please try again later.")
        return
      }
      setEmail(submittedEmail)
      setRequested(true)
    } catch {
      setError("Check your connection and try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-5 text-xl font-semibold">
          {requested ? "Check your inbox" : "Reset admin password"}
        </DialogTitle>
        <DialogDescription aria-live="polite" aria-atomic="true">
          {requested ? (
            <>
              If <strong className="font-semibold text-foreground wrap-anywhere">{email}</strong>{" "}
              belongs to an active admin, you’ll receive a reset link.
              <span className="mt-3 block">
                Didn’t get an email? Check your spam folder or double-check the address above.
              </span>
            </>
          ) : (
            "Enter your admin email to get a reset link. Staff and managers can ask an admin to reset their password."
          )}
        </DialogDescription>
      </DialogHeader>
      {requested ? (
        <div className="grid gap-2">
          <DialogClose asChild>
            <Button type="button" className="h-11">Back to sign in</Button>
          </DialogClose>
          <Button
            type="button"
            variant="link"
            className="h-10 text-brand-strong"
            onClick={() => setRequested(false)}
          >
            Try another email
          </Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleRequest}>
          <label className="grid gap-2 font-medium">
            Admin email
            <Input
              className="h-11"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setError("")
              }}
              autoFocus
              required
              readOnly={pending}
            />
          </label>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <Button type="submit" className="h-11 w-full" disabled={pending}>
            {pending ? "Requesting link…" : "Send reset link"}
          </Button>
        </form>
      )}
    </>
  )
}
