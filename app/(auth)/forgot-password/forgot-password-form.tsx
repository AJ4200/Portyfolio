"use client";

import { useActionState } from "react";
import {
  requestPasswordResetAction,
  type EmailActionState,
} from "@/app/email-actions";

const initialState: EmailActionState = {};

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    requestPasswordResetAction,
    initialState,
  );
  return (
    <form className="auth-form" action={action}>
      <label>
        <span>Email address</span>
        <input
          className="field-input"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </label>
      {state.error && <p className="form-error">{state.error}</p>}
      {state.message && <p className="form-success">{state.message}</p>}
      <button className="button button-dark button-wide" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}
