"use client";

import { useActionState } from "react";
import {
  changePasswordAction,
  deleteAccountAction,
  disconnectGoogleAction,
  updateProfileAction,
  type AccountActionState,
} from "@/app/dashboard/account-actions";

const initialState: AccountActionState = {};

function Feedback({ state }: { state: AccountActionState }) {
  if (state.error) return <p className="form-error">{state.error}</p>;
  if (state.message) return <p className="form-success">{state.message}</p>;
  return null;
}

export function ProfileSettingsForm({
  name,
  username,
  email,
}: {
  name: string;
  username: string;
  email: string;
}) {
  const [state, action, pending] = useActionState(
    updateProfileAction,
    initialState,
  );
  return (
    <form className="settings-form" action={action}>
      <div className="settings-fields">
        <label className="field-label">
          <span>Name</span>
          <input className="field-input" name="name" defaultValue={name} required />
        </label>
        <label className="field-label">
          <span>Username</span>
          <input
            className="field-input"
            name="username"
            defaultValue={username}
            pattern="[a-z0-9-]+"
            required
          />
        </label>
        <label className="field-label settings-wide">
          <span>Email</span>
          <input
            className="field-input"
            name="email"
            type="email"
            defaultValue={email}
            required
          />
        </label>
      </div>
      <Feedback state={state} />
      <button className="button button-dark button-small" disabled={pending}>
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

export function PasswordSettingsForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState(
    changePasswordAction,
    initialState,
  );
  return (
    <form className="settings-form" action={action}>
      <div className="settings-fields">
        {hasPassword && (
          <label className="field-label settings-wide">
            <span>Current password</span>
            <input
              className="field-input"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
        )}
        <label className="field-label settings-wide">
          <span>{hasPassword ? "New password" : "Set a password"}</span>
          <input
            className="field-input"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </label>
      </div>
      <Feedback state={state} />
      <button className="button button-dark button-small" disabled={pending}>
        {pending ? "Updating…" : hasPassword ? "Change password" : "Set password"}
      </button>
    </form>
  );
}

export function DisconnectGoogleForm() {
  const [state, action, pending] = useActionState(
    disconnectGoogleAction,
    initialState,
  );
  return (
    <form action={action}>
      <Feedback state={state} />
      <button className="danger-text-button" disabled={pending}>
        {pending ? "Disconnecting…" : "Disconnect"}
      </button>
    </form>
  );
}

export function DeleteAccountForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState(
    deleteAccountAction,
    initialState,
  );
  return (
    <form className="settings-form" action={action}>
      <label className="field-label">
        <span>Type “{username}” to confirm permanent deletion</span>
        <input
          className="field-input"
          name="confirmation"
          autoComplete="off"
          required
        />
      </label>
      <Feedback state={state} />
      <button className="danger-button" disabled={pending}>
        {pending ? "Deleting…" : "Delete account permanently"}
      </button>
    </form>
  );
}
