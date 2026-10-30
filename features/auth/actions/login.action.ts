"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { ApiError, apiService } from "@/features/auth/services/auth.service"
import { readRoleClaim } from "@/features/admin/server/admin-access-policy"
import { isValidReturnTo } from "@/shared/auth/return-to"

export async function loginAction(formData: FormData) {
  const email = formData.get("email")
  const password = formData.get("password")
  const returnTo = formData.get("returnTo")

  if (typeof email !== "string" || typeof password !== "string") {
    throw new Error("Informe seu e-mail e sua senha.")
  }

  let role: string | null = null
  try {
    const { accessToken, refreshToken } = await apiService.login({ email, password })
    role = readRoleClaim(accessToken)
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
      if (error.status === 401) throw new Error("E-mail ou senha incorretos.")
      throw new Error(error.message)
    }
    throw error
  }

  if (role === "ADMIN") redirect("/admin")
  redirect(isValidReturnTo(returnTo) ? returnTo : "/assinatura")
}
