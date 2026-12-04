"use client";

import { useActionState } from "react";
import {
  createSiteAction,
  type SiteFormState,
} from "@/app/dashboard/site-actions";

const initialState: SiteFormState = {};

export function CreateSiteForm() {
  const [state, action, pending] = useActionState(
    createSiteAction,
    initialState,
  );

  return (
    <form className="create-site-form" action={action}>
      <div className="create-site-fields">
        <label className="field-label">
          <span>Site name</span>
          <input
            className="field-input"
            name="title"
            placeholder="My design work"
            minLength={2}
            maxLength={80}
            required
          />
        </label>
        <label className="field-label">
          <span>Site address</span>
          <div className="input-prefix">
            <span>/you/</span>
            <input
              name="slug"
              placeholder="design"
              pattern="[a-z0-9-]+"
              maxLength={48}
            />
          </div>
        </label>
        <button className="button button-dark" type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create site"}
        </button>
      </div>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
