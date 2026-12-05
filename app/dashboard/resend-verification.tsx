"use client";

import { useActionState } from "react";
import {
  resendVerificationAction,
  type EmailActionState,
} from "@/app/email-actions";

const initialState: EmailActionState = {};

export function ResendVerification() {
  const [state, action, pending] = useActionState(
    resendVerificationAction,
    initialState,
  );
  return (
    <div className="verification-banner">
      <div>
        <strong>Verify your email</strong>
        <span>Secure password recovery and account notifications.</span>
      </div>
      <form action={action}>
        <button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Resend email"}
        </button>
      </form>
      {state.error && <small role="alert">{state.error}</small>}
      {state.message && <small role="status">{state.message}</small>}
    </div>
  );
}
