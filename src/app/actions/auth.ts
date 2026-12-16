"use server"

import { signIn, signOut } from "@/auth"
import { AuthError } from "next-auth"

function resolveRedirectTarget(url: string | null): string {
  if (!url || url === "/" || !url.startsWith("/") || url.startsWith("//")) {
    return "/dashboard"
  }
  return url
}

export type LoginActionState = {
  success?: boolean
  redirectTo?: string
  error?: string
} | null

export async function loginWithCredentials(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const email = String(formData.get("email") || "").trim()
  const password = String(formData.get("password") || "")
  const callbackUrl = formData.get("callbackUrl") as string | null

  if (!email || !password) {
    return { success: false, error: "Please enter both email and password." }
  }

  const target = resolveRedirectTarget(callbackUrl)

  try {
    await signIn("credentials", {
      email,
      password,
      redirect: false,
    })
    return { success: true, redirectTo: target }
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { success: false, error: "Invalid email or password." }
        default:
          return { success: false, error: "Authentication error. Please try again." }
      }
    }
    throw error
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" })
}
