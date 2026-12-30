export interface ResponseData {
  error: boolean;
  message: string;
  [key: string]: any;
}
export interface User {
  name: string;
  username: string;
  email?: string;
  groups: readonly string[];
  clientRoles: readonly string[];
}
export interface ResourcePermission {
  readonly resource: string;
  readonly scopes: readonly string[];
}
export interface UserContext {
  readonly authenticated: true;
  readonly currentTool: string;
  readonly currentClient: string;
  readonly identity: {
    readonly sub: string;
    readonly preferredUsername?: string;
    readonly name?: string;
    readonly givenName?: string;
    readonly familyName?: string;
    readonly email?: string;
  };
  readonly realmRoles: readonly string[];
  readonly clientRoles: readonly string[];
  readonly groups: readonly string[];
  readonly permissions: readonly ResourcePermission[];
  readonly contextExpiresAt: number;
  readonly permissionsExpiresAt: number;
  readonly sessionExpiresAt: number;
  readonly sessionAbsoluteExpiresAt: number;
}

export interface Person {
  id: string;
  uuidColumn?: string;
  fullName: string;
  identityCard: string;
  nup: string | undefined;
  isPolice: boolean;
  phoneNumber?: string | null;
  accountNumber?: string | null;
}

export interface Parameters {
  id: string;
  maxProducts: number;
  maxAmountProduct: number;
  currencySymbol: string;
}

export interface PaymentType {
  id: string | number;
  name: string;
  shortname?: string;
  description?: string;
  shortened?: string;
  isActive?: boolean;
}

export interface FinancialEntities {
  id: string;
  name: string;
  code?: string;
  isActive?: boolean;
}

export interface Products {
  id: number;
  name: string;
  code?: string;
  price: number | string;
  unitInstitutionId: number;
  isValid?: boolean;
}

export interface CurrencyType {
  id: string | number;
  name: string;
  shortname: string;
  symbol?: string | null;
  isActive?: boolean;
}

export interface UnitInstitution {
  id: string | number;
  name: string;
  shortname?: string | null;
  financialEntityId: number;
  accountId: number;
  currencyTypeId: number;
  isActive?: boolean;
}

export interface SaleRecord {
  id: string | number;
  code: string;
  state: "PENDIENTE" | "PAGADO" | "EXPIRADO";
  gestion?: string;
  productId: number;
  currencyTypeId: number;
  paymentTypeId: number;
  unitInstitutionId: number;
  financialEntityId?: number;
  personId: number;
  personNup: string;
  personUuid: string;
  personFullName: string;
  personPhone?: string | null;
  personIdentityCard: string;
  personAccountNumber?: string | null;
  accountNumber?: string | null;
  bankReceiptNumber?: string | null;
  clientName: string;
  clientIdentityCard?: string | null;
  pathFile?: string | null;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface SaleDetail {
  sale_id: string | number;
  sale_code: string;
  state: "PENDIENTE" | "PAGADO" | "EXPIRADO";
  gestion: string;
  person_id?: number | null;
  person_nup?: string | null;
  person_full_name?: string | null;
  person_identity_card?: string | null;
  client_name?: string | null;
  client_identity_card?: string | null;
  payment_type_id?: number | null;
  payment_type_name?: string | null;
  product_id: number;
  product_code: string;
  product_name: string;
  product_price: string | number;
  unit_institution_id: number;
  unit_institution_name: string;
  product_correlative_number?: string | number | null;
  voucher_gestion?: string | null;
  voucher_correlative_number?: string | number | null;
  voucher_id?: string | number | null;
  voucher_uuid?: string | null;
  voucher_code?: string | null;
  voucher_amount?: string | number | null;
}

export interface ProductSalesReport {
  unit_institution_id: number;
  unit_institution_name: string;
  product_code: string;
  product_name: string;
  currency_type_id?: number;
  currency_shortname: string;
  gestion: string;
  sales_count: string | number;
  total_amount: string | number;
  last_product_correlative?: string | number | null;
}

export interface QrAuditLog {
  id: string | number;
  saleId?: string | number | null;
  qrPaymentId?: string | number | null;
  qrId?: string | null;
  eventType: string;
  source: string;
  outcome: "INFO" | "WARN" | "ERROR" | string;
  correlationId?: string | null;
  message?: string | null;
  requestPayload?: unknown;
  responsePayload?: unknown;
  errorCode?: string | null;
  errorMessage?: string | null;
  createdAt?: string;
}

export interface QrPaymentInfo {
  saleId: string | number;
  saleCode?: string;
  saleState?: "PENDIENTE" | "PAGADO" | "EXPIRADO";
  qrPaymentId?: string | number;
  qrId?: string | null;
  qrStatus?: "PENDIENTE" | "PAGADO" | "RECHAZADO" | "EXPIRADO" | "ERROR";
  qrImage?: string | null;
  amount?: string | number;
  currencyCode?: string;
  expiresAt?: string;
  expiresAtLocal?: string;
  paidAt?: string | null;
  expiredAt?: string | null;
  voucher?: {
    id?: string | number;
    code?: string;
    amount?: string | number;
    unitInstitutionId?: string | number;
  } | null;
}

export interface VoucherRecord {
  id: string | number;
  uuid?: string;
  code: string;
  amount: string | number;
  unitInstitutionId?: string | number;
  voucherCorrelativeId?: string | number;
  createdAt?: string;
}

export interface SaleProduct {
  id?: number;
  productId: number;
  name: string;
  price: number | string;
  amount: number;
  total?: number;
  saleId?: number;
  fileNumber?: FileNumber;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface FileNumber {
  id: number;
  sale_id: number;
  product_id: number;
  fileNumber: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface Voucher {
  id?: number;
  saleId?: number;
  total?: number;
  identityCardCustomer?: string;
  paymentLocation?: string;
  receiptNumber?: string;
  description?: string;
  paymentType?: PaymentTypes;
  customer?: string;
  depositDate?: string;
}

export interface PaymentTypes {
  id: string;
  name: string;
  description?: string;
  shortened?: string;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface Groups {
  id: string;
  name: string;
  description: string;
}

export interface Sale {
  id: number;
  code: string;
  saleState: string;
  personId?: number;
  receptionist?: string;
  saleProducts: SaleProduct[];
  voucher: Voucher;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface QrPaymentSale {
  id: number;
  personId?: number;
  qrId?: string;
  qrImagen?: string;
  qrState?: string;
  expirationDate?: string;
  createdAt?: string;
  updatedAt?: string;
  dataResponse?: any;
}
