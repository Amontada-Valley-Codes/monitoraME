"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { ApiError, apiService } from "@/features/auth/services/auth.service"
import { postLoginDestination } from './post-login-destination'

export async function loginAction(formData: FormData) {
  const email = formData.get("email")
  const password = formData.get("password")
  const returnTo = formData.get("returnTo")

  if (typeof email !== "string" || typeof password !== "string") {
    throw new Error("Informe seu e-mail e sua senha.")
  }

  let destination = '/assinatura'
  try {
    const { accessToken, refreshToken } = await apiService.login({ email, password })
    destination = postLoginDestination(accessToken, returnTo)
    const cookieStore = await cookies()

    if (accessToken) {
      cookieStore.set({
        name: "access_token",
        value: accessToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 15,
        sameSite: "lax",
      })
    }

    if (refreshToken) {
      cookieStore.set({
        name: "refresh_token",
        value: refreshToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        sameSite: "lax",
      })
    }
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) throw new Error("Credenciais inválidas. Confira seu e-mail ou senha e tente novamente.")
      throw new Error(error.message)
    }
    throw error
  }

  redirect(destination)
}
