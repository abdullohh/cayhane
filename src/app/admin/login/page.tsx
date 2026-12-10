import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { ActionForm, Submit } from "@/components/admin/ui";
import { login } from "../actions";

export const metadata: Metadata = { title: "Вход", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-cream px-5">
      <div className="w-full max-w-sm">
        <Logo className="h-9 w-auto text-navy" />
        <p className="kicker mt-6 text-muted">Панель управления</p>
        <ActionForm action={login} className="mt-8 space-y-6">
          <label className="field">
            <span className="label">E-mail</span>
            <input name="email" type="email" required autoComplete="username" className="input" />
          </label>
          <label className="field">
            <span className="label">Пароль</span>
            <input name="password" type="password" required autoComplete="current-password" className="input" />
          </label>
          <Submit className="w-full justify-center">Войти</Submit>
        </ActionForm>
      </div>
    </main>
  );
}
