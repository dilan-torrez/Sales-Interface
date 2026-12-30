"use server";

import {
  Person,
  ResponseData,
} from "@/utils/interfaces";
import { apiClient } from "@/utils/services/GatewayServerClient";

function parsePayload(payload: any): ResponseData {
  if (
    payload &&
    typeof payload === "object" &&
    Object.prototype.hasOwnProperty.call(payload, "error")
  ) {
    return {
      error: Boolean(payload.error),
      message: payload.message ?? "Ocurrió un error",
      data: payload.data,
    };
  }

  return {
    error: false,
    message: "",
    data: payload,
  };
}

function errorResponse(message: string, data?: unknown): ResponseData {
  return { error: true, message, data };
}

function mapPerson(uuid: string, payload: any): Person {
  const source = payload?.data ?? payload;

  const fullName =
    source?.fullName ||
    [source?.firstName, source?.secondName, source?.lastName, source?.mothersLastName]
      .filter(Boolean)
      .join(" ");

  const nup = source?.nup ?? source?.nupNumber ?? undefined;
  const rawPhone = source?.phoneNumber || source?.cellPhoneNumber || null;
  const phoneNumber = rawPhone
    ? String(rawPhone).split(",")[0].trim().slice(0, 30)
    : null;

  return {
    id: String(source?.id ?? ""),
    uuidColumn: uuid,
    fullName,
    identityCard: source?.identityCard ?? "",
    nup: nup !== null && nup !== undefined ? String(nup) : undefined,
    isPolice: Boolean(source?.features?.isPolice ?? source?.nup),
    phoneNumber,
    accountNumber: source?.accountNumber ?? null,
  };
}

export const getPersonAffiliates = async (
  personId: string | number,
): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET(
      `sales/persons/${personId}/affiliates`,
    );
    const payload = await response.json();
    return {
      error: false,
      message: "",
      data: Array.isArray(payload) ? payload : payload?.data ?? [],
    };
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "No se pudieron obtener los afiliados de la persona",
      [],
    );
  }
};

export const getPersonDetails = async (
  uuid: string,
): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET(`sales/persons/${uuid}/details`);
    const payload = await response.json();
    const parsed = parsePayload(payload);

    if (parsed.error) return parsed;

    const person = mapPerson(uuid, parsed.data);

    if (!person.isPolice && !person.nup) {
      const affiliateResult = await getPersonAffiliates(person.id);
      const affiliates = Array.isArray(affiliateResult.data)
        ? affiliateResult.data
        : [];
      const affiliate =
        affiliates.find(
          (item: any) => item?.state === true && item?.nup !== null && item?.nup !== undefined,
        ) ??
        affiliates.find(
          (item: any) => item?.nup !== null && item?.nup !== undefined,
        );

      if (affiliate?.nup !== null && affiliate?.nup !== undefined) {
        person.nup = String(affiliate.nup);
      }
    }

    return {
      error: false,
      message: parsed.message,
      data: person,
    };
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "No se pudieron obtener los datos de la persona",
    );
  }
};

export const searchPerson = async (
  value: string,
  type: string,
): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET(
      `sales/persons/search/${encodeURIComponent(value)}/${encodeURIComponent(type)}`,
    );
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "Ocurrió un error al buscar a la persona",
    );
  }
};

export const getProducts = async (): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET("sales/products", { isValid: "true" });
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "No se pudieron obtener los productos",
      [],
    );
  }
};

export const getPaymentTypes = async (): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET("sales/paymentTypes");
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "No se pudieron obtener los tipos de pago",
      [],
    );
  }
};

export const getUnitInstitutions = async (): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET("sales/unitInstitutions");
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "No se pudieron obtener las unidades institucionales",
      [],
    );
  }
};

export const getCurrencyTypes = async (): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET("sales/currencyTypes");
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "No se pudieron obtener las monedas",
      [],
    );
  }
};

export const postCreateSale = async (body: any): Promise<ResponseData> => {
  try {
    const response = await apiClient.POST("sales/sales", body);
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(error?.message ?? "No se pudo registrar la venta");
  }
};

export const postCreateVoucher = async (
  saleId: string | number,
): Promise<ResponseData> => {
  try {
    const response = await apiClient.POST("sales/vouchers", {
      saleId: Number(saleId),
    });
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(error?.message ?? "No se pudo emitir el voucher");
  }
};

export const getPersonSales = async (
  personId: string | number,
): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET("sales/sales", { personId });
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "No se pudieron obtener las ventas de la persona",
      [],
    );
  }
};

export const getSalesWithCorrelatives = async (): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET("sales/reports/salesWithCorrelatives");
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "No se pudo obtener el detalle de las ventas",
      [],
    );
  }
};

export const getProductSalesReport = async (): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET("sales/reports/byUnitProduct");
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(
      error?.message ?? "No se pudo obtener el reporte de productos",
      [],
    );
  }
};

export const postGenerateQr = async (
  saleId: string | number,
): Promise<ResponseData> => {
  try {
    const response = await apiClient.POST("sales/qr/generate", {
      saleId: Number(saleId),
    });
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(error?.message ?? "No se pudo generar el QR");
  }
};

export const getQrStatus = async (filters: {
  saleId?: string | number;
  qrId?: string;
}): Promise<ResponseData> => {
  try {
    const params: Record<string, string | number> = {};
    if (filters.saleId !== undefined) params.saleId = filters.saleId;
    if (filters.qrId) params.qrId = filters.qrId;
    const response = await apiClient.GET("sales/qr/status", params);
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(error?.message ?? "No se pudo consultar el QR");
  }
};

export const getPendingQr = async (
  personId: string | number,
): Promise<ResponseData> => {
  try {
    const response = await apiClient.GET("sales/qr/pending", { personId });
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(error?.message ?? "No se pudieron obtener los QR pendientes", []);
  }
};

export const getQrAudit = async (filters: {
  saleId?: string | number;
  qrId?: string;
  eventType?: string;
  limit?: number;
} = {}): Promise<ResponseData> => {
  try {
    const params: Record<string, string | number> = {};
    if (filters.saleId !== undefined) params.saleId = filters.saleId;
    if (filters.qrId) params.qrId = filters.qrId;
    if (filters.eventType) params.eventType = filters.eventType;
    if (filters.limit !== undefined) params.limit = filters.limit;
    const response = await apiClient.GET("sales/qrAudit", params);
    const data = await response.json();

    return parsePayload(data);
  } catch (error: any) {
    return errorResponse(error?.message ?? "No se pudo obtener la auditoría QR", []);
  }
};
