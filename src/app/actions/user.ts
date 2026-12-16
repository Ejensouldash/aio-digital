"use server"

import bcrypt from "bcryptjs"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasModule } from "@/lib/access"
import type { Role } from "@prisma/client"

export async function createUserAction(input: {
  name: string
  email: string
  password: string
  role: Role
  department?: string
  modules: string[]
}) {
  try {
    const access = await getAccessInfo()
    if (!access || (!access.isSuperAdmin && !hasModule(access, "USERS_MANAGE"))) {
      return { success: false, error: "Only administrators can create users." }
    }

    const emailClean = input.email.toLowerCase().trim()
    if (!emailClean || !input.password || input.password.length < 6) {
      return { success: false, error: "Valid email and password (min 6 chars) are required." }
    }

    const exists = await prisma.user.findUnique({ where: { email: emailClean } })
    if (exists) return { success: false, error: "A user with this email already exists." }

    const hashedPassword = await bcrypt.hash(input.password, 10)
    await prisma.user.create({
      data: {
        name: input.name.trim(),
        email: emailClean,
        password: hashedPassword,
        role: input.role,
        department: input.department?.trim() || null,
        modules: input.modules,
      },
    })

    revalidatePath("/users")
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to create user." }
  }
}

export async function updateUserDetailsAction(
  userId: string,
  input: {
    name: string
    email: string
    role: Role
    department?: string
    newPassword?: string
  }
) {
  try {
    const access = await getAccessInfo()
    if (!access || (!access.isSuperAdmin && !hasModule(access, "USERS_MANAGE"))) {
      return { success: false, error: "Unauthorized" }
    }

    const existingTarget = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, email: true },
    })
    if (!existingTarget) {
      return { success: false, error: "User not found." }
    }

    const emailClean = input.email.toLowerCase().trim()
    if (emailClean !== existingTarget.email) {
      const emailTaken = await prisma.user.findUnique({
        where: { email: emailClean },
        select: { id: true },
      })
      if (emailTaken && emailTaken.id !== userId) {
        return { success: false, error: "Another user with this email already exists." }
      }
    }

    if (existingTarget.role === "SUPERADMIN" && input.role !== "SUPERADMIN") {
      const superadminCount = await prisma.user.count({ where: { role: "SUPERADMIN" } })
      if (superadminCount <= 1) {
        return {
          success: false,
          error: "Cannot demote the last remaining SUPERADMIN account.",
        }
      }
    }

    const data: Record<string, unknown> = {
      name: input.name.trim(),
      email: emailClean,
      role: input.role,
      department: input.department?.trim() || null,
    }

    if (input.newPassword && input.newPassword.length >= 6) {
      data.password = await bcrypt.hash(input.newPassword, 10)
    }

    await prisma.user.update({
      where: { id: userId },
      data,
    })

    revalidatePath("/users")
    revalidatePath(`/users/${userId}/access`)
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to update user." }
  }
}

export async function updateUserModules(userId: string, modules: string[]) {
  try {
    const access = await getAccessInfo()
    if (!access || (!access.isSuperAdmin && !hasModule(access, "USERS_MANAGE"))) {
      return { success: false, error: "Only administrators can update module access." }
    }

    await prisma.user.update({
      where: { id: userId },
      data: { modules },
    })

    revalidatePath("/users")
    revalidatePath(`/users/${userId}/access`)
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to update modules." }
  }
}

export async function deleteUserAction(userId: string) {
  try {
    const access = await getAccessInfo()
    if (!access || (!access.isSuperAdmin && !hasModule(access, "USERS_MANAGE"))) {
      return { success: false, error: "Unauthorized" }
    }
    if (access.userId === userId) {
      return { success: false, error: "You cannot delete your own active account." }
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, role: true },
    })
    if (!target) {
      return { success: false, error: "User not found." }
    }

    if (target.role === "SUPERADMIN") {
      const superadminCount = await prisma.user.count({ where: { role: "SUPERADMIN" } })
      if (superadminCount <= 1) {
        return {
          success: false,
          error: "Cannot delete the last remaining SUPERADMIN account.",
        }
      }
    }

    await prisma.user.delete({ where: { id: userId } })
    revalidatePath("/users")
    return { success: true, deletedName: target.name }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to delete user." }
  }
}
