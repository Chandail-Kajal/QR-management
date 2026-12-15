import { api } from "@/lib/api";
import {
  IApiMetaErrorStack,
  IApiMetaPagination,
  IApiResponse,
  TCreateQRDTO,
  TQRDTO,
  TUpdateQRDTO,
} from "@/types";
import { AxiosError } from "axios";

interface Params {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  type?: string;
}

export async function getQRs(params: Params) {
  const res = await api.get<IApiResponse<TQRDTO[], IApiMetaPagination>>(
    "/qrs",
    {
      params,
    },
  );
  return {
    items: res.data.data,
    pagination: res.data.meta.pagination,
  };
}

export async function getQRDetails(qrId: string) {
  const res = await api.get<IApiResponse<TQRDTO>>(`/qrs/${qrId}`);
  return res.data.data;
}

export async function getFolderQRs(
  params: Params,
  meta: { folderId: number | string; userId?: string },
) {
  console.log({ meta });
  const res = await api.get<IApiResponse<TQRDTO[], IApiMetaPagination>>(
    `/qrs/folders/${meta.folderId}`,
    {
      params: {
        userId: meta.userId,
        ...params,
      },
    },
  );
  return {
    items: res.data.data,
    pagination: res.data.meta?.pagination,
  };
}

export async function getQrTypeCounts(data: {
  folderId?: number | string;
  userId?: string;
}) {
  const res = await api.get<IApiResponse<{ type: string; count: number }[]>>(
    `/qrs/type-counts`,
    {
      params: {
        ...(data.folderId && { folderId: data.folderId }),
        ...(data.userId && { userId: data.userId }),
      },
    },
  );
  const result = res.data.data || [];
  return result;
}

function buildQrRequestBody(data: TCreateQRDTO) {
  const { file, ...rest } = data;
  if (file instanceof File) {
    const formData = new FormData();
    formData.append("name", rest.name);
    formData.append("type", rest.type);
    formData.append("isActive", String(rest.isActive ?? true));
    formData.append("content", JSON.stringify(rest.content ?? {}));
    if (rest.folderId !== undefined && rest.folderId !== null) {
      formData.append("folderId", String(rest.folderId));
    }
    if (rest.userId !== undefined && rest.userId !== null) {
      formData.append("userId", String(rest.userId));
    }
    if (rest.scanLimit !== undefined && rest.scanLimit !== null) {
      formData.append("scanLimit", String(rest.scanLimit));
    }
    formData.append("file", file);
    return formData;
  }
  return rest;
}

export async function createQR(data: TCreateQRDTO) {
  try {
    const body = buildQrRequestBody(data);
    const res = await api.post<IApiResponse<TQRDTO>>("/qrs", body);
    return res.data.data;
  } catch (error) {
    throw new Error(
      (error as AxiosError<IApiResponse<IApiMetaErrorStack>>).response?.data
        ?.message || "Failed to create QR code",
    );
  }
}

export async function updateQr(id: number | string, data: TUpdateQRDTO) {
  try {
    const body = buildQrRequestBody(data);
    const res = await api.patch<IApiResponse<TQRDTO>>("/qrs/" + id, body);
    return res.data.data;
  } catch (error) {
    throw new Error(
      (error as AxiosError<IApiResponse<IApiMetaErrorStack>>).response?.data
        ?.message || "Failed to update QR code",
    );
  }
}

export async function deleteQR(id: number | string) {
  try {
    await api.delete("/qrs/" + id);
  } catch (error) {
    throw new Error(
      (error as AxiosError<IApiResponse<IApiMetaErrorStack>>).response?.data
        .message,
    );
  }
}

export async function changeStatus(data: { id: number; isActive: boolean }) {
  try {
    await api.put("/qrs/" + data.id, { isActive: data.isActive });
  } catch (error) {
    throw new Error(
      (error as AxiosError<IApiResponse<IApiMetaErrorStack>>).response?.data
        .message,
    );
  }
}
