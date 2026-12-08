import { api } from "@/lib/api";
import { IApiResponse, ILoginResponseDTO } from "@/types";
import { AxiosError } from "axios";

type LoginValues = {
    email: string,
    password: string
}

type ChangePassword = {
    newPassword: string;
    currentPassword: string;
}

export type ForgotPasswordResponseDTO = {
    success: boolean;
    message: string;
    resetLink?: string;
    token?: string;
};

export type ResetPasswordPayload = {
    token: string;
    password: string;
};

export const login = async (values: LoginValues) => {
    const response = await api.post<IApiResponse<ILoginResponseDTO>>(
        "/auth/login",
        values,
    );
    return response.data.data
}

export const forgotPassword = async (email: string) => {
    const response = await api.post<IApiResponse<ForgotPasswordResponseDTO>>(
        "/auth/forgot-password",
        { email: email.trim() },
    );
    return response.data.data;
};

export const resetPassword = async (payload: ResetPasswordPayload) => {
    const response = await api.post<IApiResponse<{ success: boolean; message: string }>>(
        "/auth/reset-password",
        payload,
    );
    return response.data.data;
};

export const changePassword = async (values: ChangePassword) => {
    try {

        await api.post<IApiResponse<null>>("/auth/change-password", values)
    } catch (error) {
        const message = (error as AxiosError<IApiResponse<null>>).response?.data.message
        throw new Error(message)
    }
}