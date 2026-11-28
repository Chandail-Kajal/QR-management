import { prisma } from "@/config/prisma";
import { ApiError } from "@/shared/utils";
import bcrypt from "bcrypt";
import { Role, SubscriptionStatus } from "@/generated/prisma/client";
import { signAccessToken, signPasswordResetToken, verifyPasswordResetToken } from "@/shared/jwt";
import { defaultMailer } from "@/libs/mailer";
import { ChangePassword, SignupDto } from "./auth.validator";
import { calculatePlanEndDate } from "./auth.utils";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserSubscription {
  allowCustomDesign: boolean;
  allowedQRTypes: string[];
  allowExpiryDate: boolean;
  allowPasswordProtection: boolean;
  analyticsHistoryDays: number | null;
  isFree: boolean;
  isActive: boolean;
  maxCampaigns: number | null;
  maxFileSizeMb: number | null;
  maxFileUploads: number | null;
  name: string;
  maxFolders: number | null;
  maxQRCodes: number | null;
  maxQRsPerFolder: number | null;
  maxScansPerQR: number | null;
  maxTotalScans: number | null;
  startDate: Date;
  expiryDate: Date | null;
  subscriptionStatus: SubscriptionStatus;
}

export interface LoginResult {
  user: AuthUser;
  subscription: UserSubscription | null;
  accessToken: string;
}

export const getUser = async (email?: string | null, id?: number | null) => {
  const user = await prisma.user.findFirst({
    where: {
      ...(email && {
        email: email.toLowerCase(),
      }),
      ...(id && {
        id,
      }),
      deletedAt: null, // Exclude soft-deleted users
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    return null;
  }

  const activeSubscription =
    (await prisma.subscription.findFirst({
      where: {
        userId: user.id,
        status: {
          in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING],
        },
      },
      select: {
        planId: true,
        startDate: true,
        id: true,
        endDate: true,
        status: true,
      },
    })) || null;
  if (!activeSubscription) throw new ApiError(400, "No subscription exists");
  const activeSubscriptionPlan = await prisma.subscriptionPlan.findUnique({
    where: { id: activeSubscription.planId },
    select: {
      allowCustomDesign: true,
      allowedQRTypes: true,
      allowExpiryDate: true,
      allowPasswordProtection: true,
      analyticsHistoryDays: true,
      isFree: true,
      isActive: true,
      maxCampaigns: true,
      maxFileSizeMb: true,
      maxFileUploads: true,
      name: true,
      maxFolders: true,
      maxQRCodes: true,
      maxQRsPerFolder: true,
      maxScansPerQR: true,
      maxTotalScans: true,
    },
  });

  console.log({ activeSubscription, activeSubscriptionPlan });

  if (!activeSubscriptionPlan) throw new ApiError(400, "Subscription plan not found");

  // Parse allowedQRTypes if it's a JSON string (stored via JSON.stringify into a Json column)
  let parsedAllowedQRTypes: string[] = [];
  if (activeSubscriptionPlan?.allowedQRTypes) {
    const raw = activeSubscriptionPlan.allowedQRTypes;
    if (typeof raw === "string") {
      try {
        parsedAllowedQRTypes = JSON.parse(raw);
      } catch {
        parsedAllowedQRTypes = [];
      }
    } else if (Array.isArray(raw)) {
      parsedAllowedQRTypes = raw as string[];
    }
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    subscription: {
      ...activeSubscriptionPlan,
      allowedQRTypes: parsedAllowedQRTypes,
      startDate: activeSubscription.startDate,
      expiryDate: activeSubscription.endDate,
      subscriptionStatus: activeSubscription.status,
    },
  };
};

export const login = async (
  email: string,
  password: string,
): Promise<LoginResult> => {
  const user = await prisma.user.findFirst({
    where: {
      email: email.toLowerCase(),
      deletedAt: null,
    },
    select: {
      id: true,
      password: true,
    },
  });
  if (!user) throw new ApiError(401, "Invalid email or password");

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) throw new ApiError(401, "Invalid email or password");

  const profile = await getUser(null, user.id);
  if (!profile) throw new ApiError(404, "User profile not found");

  const accessToken = signAccessToken({
    userId: profile.user.id,
    userRole: profile.user.role,
  });
  return { ...profile, accessToken };
};

export async function createUser(dto: SignupDto) {
  const normalizedEmail = dto.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: {
      email: normalizedEmail,
    },
  });

  if (existing) {
    throw new ApiError(400, "Email already exists");
  }

  const hashedPassword = await bcrypt.hash(dto.password, 10);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: dto.name,
        email: normalizedEmail,
        password: hashedPassword,
        role: Role.USER,
      },
    });

    /**
     * Determine which subscription plan the user should receive.
     *
     * If planId is provided:
     *   - Validate that the plan exists and is active.
     *
     * If planId is not provided:
     *   - Assign the active free plan.
     */
    const plan = dto.planId
      ? await tx.subscriptionPlan.findFirst({
          where: {
            id: dto.planId,
            isActive: true,
          },
          select: {
            id: true,
            isFree: true,
            intervalType: true,
            intervalValue: true,
          },
        })
      : await tx.subscriptionPlan.findFirst({
          where: {
            isFree: true,
            isActive: true,
          },
          select: {
            id: true,
            isFree: true,
            intervalType: true,
            intervalValue: true,
          },
        });

    if (!plan) {
      throw new ApiError(
        400,
        dto.planId
          ? "Requested plan is not available!"
          : "No Free plan is available!",
      );
    }

    const startDate = new Date();

    const endDate = calculatePlanEndDate(
      startDate,
      plan.intervalType,
      plan.intervalValue,
    );

    await tx.subscription.create({
      data: {
        userId: user.id,
        planId: plan.id,
        status: plan.isFree
          ? SubscriptionStatus.TRIALING
          : SubscriptionStatus.ACTIVE,
        startDate,
        endDate,
      },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  });
}

export async function changePassword(
  userId: number,
  passwords: ChangePassword,
) {
  const existingUser = await prisma.user.findFirst({
    where: { id: userId },
    select: { id: true, password: true },
  });
  if (!existingUser) throw new ApiError(404, "User not exists");
  const isCurrentPasswordMatched = await bcrypt.compare(
    passwords.currentPassword,
    existingUser.password,
  );
  if (!isCurrentPasswordMatched)
    throw new ApiError(400, "Current password is invalid");
  const newHash = await bcrypt.hash(passwords.newPassword, 10);
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      password: newHash,
    },
  });

  return updatedUser;
}

export async function forgotPassword(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: {
      email: normalizedEmail,
      deletedAt: null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
    },
  });

  if (!user) {
    return {
      success: true,
      message: "If an account exists with this email address, a password reset link has been dispatched.",
    };
  }

  const resetToken = signPasswordResetToken({
    userId: user.id,
    email: user.email,
    pwdHash: user.password.slice(-10),
  });

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
  const resetLink = `${frontendUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(user.email)}`;

  await defaultMailer.sendMail({
    from: `"QR Management" <kajalekarigar@gmail.com>`,
    to: user.email,
    subject: "Reset Your Password - QR Management",
    text: `Hello ${user.name},\n\nYou requested to reset your password for QR Management.\nPlease click the link below to set a new password:\n\n${resetLink}\n\nThis link is valid for 30 minutes. If you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff; color: #1e293b;">
        <div style="text-align: center; margin-bottom: 20px;">
          <div style="display: inline-block; padding: 10px 16px; background: linear-gradient(135deg, #9333ea, #4f46e5); color: #ffffff; border-radius: 12px; font-weight: bold; font-size: 18px;">QR</div>
        </div>
        <h2 style="color: #1e1b4b; text-align: center; margin-top: 0;">Reset Your Password</h2>
        <p>Hello <strong>${user.name}</strong>,</p>
        <p>We received a request to reset the password for your QR Management account (<strong>${user.email}</strong>).</p>
        <div style="margin: 26px 0; text-align: center;">
          <a href="${resetLink}" style="background: linear-gradient(135deg, #9333ea, #4f46e5); color: #ffffff !important; padding: 13px 28px; border-radius: 10px; text-decoration: none; font-weight: bold; display: inline-block; box-shadow: 0 4px 14px rgba(147, 51, 234, 0.35);">Reset Password</a>
        </div>
        <p style="font-size: 13px; color: #64748b;">If the button above does not work, copy and paste this link into your browser:</p>
        <div style="background: #f8fafc; padding: 10px 12px; border-radius: 8px; border: 1px solid #e2e8f0; font-size: 12px; color: #4f46e5; word-break: break-all;">
          ${resetLink}
        </div>
        <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
        <p style="font-size: 11px; color: #94a3b8; text-align: center;">Sent from kajalekarigar@gmail.com • Link expires in 30 minutes</p>
      </div>
    `,
  });

  return {
    success: true,
    message: "Password reset link has been dispatched to your email address.",
    resetLink,
    token: resetToken,
  };
}

export async function resetPasswordWithToken(token: string, newPassword: string) {
  if (!token || !token.trim()) {
    throw new ApiError(400, "Reset token is required");
  }

  if (!newPassword || newPassword.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters long");
  }

  let decoded: { userId: number; email: string; pwdHash: string };
  try {
    decoded = verifyPasswordResetToken(token.trim());
  } catch (err) {
    throw new ApiError(400, "This password reset link is invalid or has expired (links are valid for 30 minutes).");
  }

  const user = await prisma.user.findFirst({
    where: {
      id: decoded.userId,
      deletedAt: null,
    },
    select: {
      id: true,
      email: true,
      password: true,
    },
  });

  if (!user) {
    throw new ApiError(404, "User account not found");
  }

  if (user.password.slice(-10) !== decoded.pwdHash) {
    throw new ApiError(400, "This password reset link has already been used. Please request a new link.");
  }

  const newHashedPassword = await bcrypt.hash(newPassword.trim(), 10);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: newHashedPassword,
    },
  });

  return {
    success: true,
    message: "Password reset successfully. You can now log in only with your new password.",
  };
}
