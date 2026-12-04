"use client";

import { useActionState } from "react";
import { signUpAction, type AuthState } from "@/app/auth-actions";
import { GoogleSignIn } from "@/components/google-sign-in";

const initialState: AuthState = {};

export function SignupForm() {
  const [state, action, pending] = useActionState(signUpAction, initialState);

  return (
    <form className="auth-form" action={action}>
      <GoogleSignIn />
      <label>
        <span>Your name</span>
        <input
          name="name"
          autoComplete="name"
          placeholder="Ada Lovelace"
          minLength={2}
          maxLength={80}
          required
        />
      </label>
      <label>
        <span>Username</span>
        <div className="input-prefix">
          <span>portyfolio.app/</span>
          <input
            name="username"
            autoComplete="username"
            placeholder="ada"
            pattern="[a-z0-9-]+"
            minLength={3}
            maxLength={30}
            required
          />
        </div>
      </label>
      <label>
        <span>Email address</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      </label>
      <label>
        <span>Password</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          minLength={8}
          maxLength={72}
          required
        />
      </label>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="button button-dark button-wide" disabled={pending}>
        {pending ? "Creating your space…" : "Create your account"}
      </button>
    </form>
  );
}
