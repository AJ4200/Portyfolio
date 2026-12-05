"use client";

import { useActionState } from "react";
import {
  resetPasswordAction,
  type EmailActionState,
} from "@/app/email-actions";

const initialState: EmailActionState = {};

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(
    resetPasswordAction,
    initialState,
  );
  return (
    <form className="auth-form" action={action}>
      <input type="hidden" name="token" value={token} />
      <label>
        <span>New password</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
      </label>
      {state.error && <p className="form-error">{state.error}</p>}
      <button className="button button-dark button-wide" disabled={pending}>
        {pending ? "Updating…" : "Choose new password"}
      </button>
    </form>
  );
}
