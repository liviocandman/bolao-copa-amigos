"use client";

import { useState } from "react";
import { LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type LoginFormProps = {
  disabled?: boolean;
};

export function LoginForm({ disabled = false }: LoginFormProps) {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");

  async function handleGoogleLogin() {
    if (disabled || googleLoading) {
      return;
    }

    setGoogleLoading(true);
    setGoogleError("");

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`
      }
    });

    if (error) {
      setGoogleLoading(false);
      setGoogleError(
        "Não foi possível abrir o login com Google. Tente de novo."
      );
    }
  }

  return (
    <div className="card flex flex-col gap-5">
      <button
        className="btn btn-primary w-full"
        type="button"
        onClick={handleGoogleLogin}
        disabled={disabled || googleLoading}
      >
        <LogIn size={16} aria-hidden="true" />
        {googleLoading ? "Abrindo Google..." : "Entrar com Google"}
      </button>

      {googleError ? (
        <p className="text-sm font-medium text-coral">{googleError}</p>
      ) : null}
    </div>
  );
}
