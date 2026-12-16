"use server"

import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"

export async function changeOwnPasswordAction(currentPassword: string, newPassword: string) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: "New password must be at least 6 characters." }
    }

    const user = await prisma.user.findUnique({ where: { id: access.userId } })
    if (!user) return { success: false, error: "User not found." }

    const valid = await bcrypt.compare(currentPassword, user.password)
    if (!valid) return { success: false, error: "Current password is incorrect." }

    const hashed = await bcrypt.hash(newPassword, 10)
    await prisma.user.update({
      where: { id: access.userId },
      data: { password: hashed },
    })

    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update password.",
    }
  }
}
