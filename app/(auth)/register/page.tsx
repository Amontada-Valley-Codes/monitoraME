import { cookies } from "next/headers"
import type { Metadata } from "next"

import { RegisterForm } from "@/components/register-form"
import { RegisterPageShell } from "@/components/register-page-shell"
import { apiService, ApiError } from "@/features/auth/services/auth.service"
import type { AuthFormData } from "@/features/auth/schemas/auth.schema"

export const metadata: Metadata = {
  title: "Criar conta | MonitoraME",
  description: "Crie sua conta MonitoraME.",
}

export default function RegisterPage() {
  async function handleRegister(data: AuthFormData) {
    "use server"
    try {
      await apiService.registerPerson({
        name: data.name,
        cpf: data.cpf.replace(/\D/g, ""),
        email: data.email,
        password: data.senha,
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        return { error: "Este e-mail ou CPF já está cadastrado. Entre na sua conta ou confira os dados informados." }
      }
      if (error instanceof ApiError && [400, 422].includes(error.status)) {
        return { error: "Confira os dados informados e tente criar sua conta novamente." }
      }
      return { error: "Não foi possível criar sua conta agora. Tente novamente em instantes." }
    }

    try {
      const { accessToken, refreshToken } = await apiService.login({ email: data.email, password: data.senha })
      const cookieStore = await cookies()
      const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", path: "/", sameSite: "lax" as const }
      cookieStore.set({ name: "access_token", value: accessToken, ...cookieOptions, maxAge: 60 * 15 })
      cookieStore.set({ name: "refresh_token", value: refreshToken, ...cookieOptions, maxAge: 60 * 60 * 24 * 7 })
    } catch {
      return { loginRequired: true }
    }
  }

  return (
    <RegisterPageShell><RegisterForm onSubmitAction={handleRegister} /></RegisterPageShell>
  )
}
