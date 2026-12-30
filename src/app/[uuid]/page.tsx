"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button, Card, Input, Label, toast } from "@heroui/react";

import {
  ButtonCard,
  ModalAlert,
  QrPaymentModal,
  UserInfo,
} from "@/components";
import {
  getQrStatus,
  postCreateSale,
  postCreateVoucher,
  postGenerateQr,
} from "@/api";
import { useSales } from "@/context";
import { QrPaymentInfo, VoucherRecord } from "@/utils/interfaces";
import { usePermissions } from "@/utils/context/PermissionContext";

function StepHeader({
  step,
  title,
  description,
}: {
  step: number;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-3 flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-600 text-sm font-bold text-white">
        {step}
      </span>
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-default-500">{description}</p>
      </div>
    </div>
  );
}

export default function Page() {
  const { uuid } = useParams<{ uuid: string }>();
  const router = useRouter();
  const { can } = usePermissions();
  const { person, products, paymentTypes, unitInstitutions, currencyTypes } =
    useSales();

  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    null,
  );
  const [paymentTypeId, setPaymentTypeId] = useState<string>("");
  const [clientName, setClientName] = useState(person.fullName ?? "");
  const [clientIdentityCard, setClientIdentityCard] = useState(
    person.identityCard ?? "",
  );
  const [bankReceiptNumber, setBankReceiptNumber] = useState("");
  const [receivedAmount, setReceivedAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [createdVoucher, setCreatedVoucher] = useState<VoucherRecord | null>(
    null,
  );
  const [createdSaleCode, setCreatedSaleCode] = useState("");
  const [createdQr, setCreatedQr] = useState<QrPaymentInfo | null>(null);
  const [qrRefreshing, setQrRefreshing] = useState(false);

  const selectedProduct =
    products.find((product) => product.id === selectedProductId) ?? null;
  const selectedPayment =
    paymentTypes.find((item) => String(item.id) === paymentTypeId) ?? null;
  const selectedUnit =
    unitInstitutions.find(
      (unit) =>
        selectedProduct &&
        Number(unit.id) === Number(selectedProduct.unitInstitutionId),
    ) ?? null;
  const selectedCurrency =
    currencyTypes.find(
      (currency) => Number(currency.id) === Number(selectedUnit?.currencyTypeId),
    ) ?? null;

  const isQr = selectedPayment?.shortname === "QR";
  const isCash = selectedPayment?.shortname === "CASH";
  const isBank = selectedPayment?.shortname === "BANK_DEPOSIT";

  const total = Number(selectedProduct?.price ?? 0);
  const currencySymbol =
    selectedCurrency?.symbol ?? selectedCurrency?.shortname ?? "Bs";
  const change = isCash ? Math.max(receivedAmount - total, 0) : 0;
  const missingAmount = isCash ? Math.max(total - receivedAmount, 0) : 0;

  const selectProduct = (product: (typeof products)[number]) => {
    if (loading) return;
    setSelectedProductId(product.id);
    if (isCash) setReceivedAmount(Number(product.price));
  };

  const selectPayment = (payment: (typeof paymentTypes)[number]) => {
    setPaymentTypeId(String(payment.id));
    if (payment.shortname === "CASH") {
      setReceivedAmount(total);
    } else {
      setReceivedAmount(0);
    }
  };

  const resetForm = () => {
    setSelectedProductId(null);
    setPaymentTypeId("");
    setClientName(person.fullName ?? "");
    setClientIdentityCard(person.identityCard ?? "");
    setBankReceiptNumber("");
    setReceivedAmount(0);
    setCreatedSaleCode("");
  };

  const validate = () => {
    if (!can("sales", "write")) {
      toast.danger("No tiene permiso para registrar ventas");
      return false;
    }
    if (!selectedProduct) {
      toast.danger("Seleccione un folder");
      return false;
    }
    if (!selectedPayment) {
      toast.danger("Seleccione la forma de pago");
      return false;
    }
    if (!selectedUnit) {
      toast.danger(
        "El folder seleccionado no tiene una unidad institucional configurada",
      );
      return false;
    }
    if (!person.nup) {
      toast.danger(
        "No se encontró el NUP del afiliado para la persona seleccionada",
      );
      return false;
    }
    if (!clientName.trim()) {
      toast.danger("Ingrese el nombre del cliente");
      return false;
    }
    if (!clientIdentityCard.trim()) {
      toast.danger("Ingrese el carnet del cliente");
      return false;
    }
    if (isBank && !bankReceiptNumber.trim()) {
      toast.danger("Ingrese el número de comprobante bancario");
      return false;
    }
    if (isCash && receivedAmount < total) {
      toast.danger("El monto pagado es menor al total de la venta");
      return false;
    }
    return true;
  };

  const createSale = async () => {
    if (!validate()) return;
    if (!selectedProduct || !selectedPayment || !selectedUnit) return;

    try {
      setLoading(true);

      const { error, message, data: sale } = await postCreateSale({
        productId: selectedProduct.id,
        currencyTypeId: selectedUnit.currencyTypeId,
        paymentTypeId: Number(selectedPayment.id),
        personNup: person.nup ?? "",
        personId: Number(person.id),
        personUuid: uuid,
        personFullName: person.fullName,
        personPhone: person.phoneNumber ?? undefined,
        personIdentityCard: person.identityCard,
        personAccountNumber: person.accountNumber ?? undefined,
        bankReceiptNumber: isBank ? bankReceiptNumber.trim() : undefined,
        clientName: clientName.trim(),
        clientIdentityCard: clientIdentityCard.trim(),
      });

      if (error) {
        toast.danger(message || "No se pudo registrar la venta");
        return;
      }

      const saleId = sale?.id;
      if (!saleId) {
        toast.danger("La venta fue registrada, pero no se recibió su identificador");
        return;
      }

      setCreatedSaleCode(String(sale.id ?? ""));

      if (isQr) {
        const qrResult = await postGenerateQr(saleId);

        if (qrResult.error) {
          toast.danger("Venta pendiente creada", {
            description:
              qrResult.message ||
              "No se pudo generar el QR. Intente nuevamente desde el historial.",
          });
          router.push(`/${uuid}/sales`);
          return;
        }

        setCreatedQr(qrResult.data);
        resetForm();
        return;
      }

      const voucherResult = await postCreateVoucher(saleId);

      if (voucherResult.error) {
        toast.warning("Venta registrada", {
          description:
            "La venta se guardó, pero no se pudo emitir el voucher. Puede emitirlo desde el historial.",
        });
        router.push(`/${uuid}/sales`);
        return;
      }

      setCreatedVoucher(voucherResult.data);
    } catch (error: any) {
      toast.danger("Error al registrar la venta", {
        description: error?.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const closeSuccess = () => {
    setCreatedVoucher(null);
    resetForm();
  };

  const refreshQr = async (silent = false) => {
    if (!createdQr?.saleId || qrRefreshing) return;
    try {
      setQrRefreshing(true);
      const result = await getQrStatus({ saleId: createdQr.saleId });
      if (result.error) {
        if (!silent) {
          toast.danger(result.message || "No se pudo actualizar el estado del QR");
        }
        return;
      }
      if (result.data) {
        setCreatedQr((current) =>
          current ? { ...current, ...result.data } : result.data,
        );
      }
    } finally {
      setQrRefreshing(false);
    }
  };

  useEffect(() => {
    if (!createdQr?.saleId || !createdQr.qrStatus) return;
    if (["PAGADO", "EXPIRADO", "RECHAZADO"].includes(createdQr.qrStatus)) {
      return;
    }

    const interval = setInterval(() => {
      void refreshQr(true);
    }, 15000);

    return () => clearInterval(interval);
  }, [createdQr?.saleId, createdQr?.qrStatus]);

  return (
    <>
      <div className="flex flex-1 min-w-0 flex-col gap-2 lg:flex-row">
        <aside className="flex w-full shrink-0 flex-col gap-2 overflow-y-auto lg:w-72">
          <UserInfo
            isPolice={person.isPolice}
            user={{
              fullName: person.fullName,
              identityCard: person.identityCard,
              nup: person.nup,
              state: true,
            }}
          />
          <Card className="border-2 border-default-200">
            <Card.Header>
              <Card.Title className="text-base">Resumen de la venta</Card.Title>
              <Card.Description>
                Se actualiza con cada selección.
              </Card.Description>
            </Card.Header>
            <Card.Content className="flex flex-col gap-3 text-sm">
              <div className="flex items-start gap-2">
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                    selectedProduct ? "bg-green-600" : "bg-default-400"
                  }`}
                >
                  1
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-default-500">
                    Folder seleccionado
                  </p>
                  <p className="break-words font-semibold">
                    {selectedProduct?.name ?? "Sin seleccionar"}
                  </p>
                  {selectedProduct && selectedUnit && (
                    <p className="break-words text-xs text-default-500">
                      {selectedUnit.shortname ?? selectedUnit.name}
                    </p>
                  )}
                </div>
              </div>

              {selectedProduct && (
                <div className="flex items-start gap-2">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      selectedPayment ? "bg-green-600" : "bg-default-400"
                    }`}
                  >
                    2
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-default-500">Forma de pago</p>
                    <p className="break-words font-semibold">
                      {selectedPayment?.name ?? "Sin seleccionar"}
                    </p>
                  </div>
                </div>
              )}

              {selectedProduct && selectedPayment && (
                <div className="flex items-start gap-2">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      clientName.trim() && clientIdentityCard.trim()
                        ? "bg-green-600"
                        : "bg-default-400"
                    }`}
                  >
                    3
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-default-500">Pagador</p>
                    <p className="break-words font-semibold">
                      {clientName.trim() || "Sin definir"}
                    </p>
                    {clientIdentityCard.trim() && (
                      <p className="text-xs text-default-500">
                        CI: {clientIdentityCard}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </Card.Content>
          </Card>
        </aside>

        <Card className="flex-1 min-w-0 border-2 p-3 overflow-y-auto">
          <div className="flex flex-col gap-4">
            <section>
              <StepHeader
                description="Una venta corresponde a una persona, un folder y un pago."
                step={1}
                title="Selecciona el folder"
              />

              {products.length === 0 ? (
                <p className="rounded-xl border border-dashed p-6 text-center text-sm text-default-500">
                  No existen folders vigentes.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((product) => (
                    <ButtonCard
                      key={product.id}
                      currencySymbol={currencySymbol}
                      disabled={loading || !can("sales", "write")}
                      isSelected={selectedProductId === product.id}
                      price={product.price}
                      subtitle={
                        (() => {
                          const unit = unitInstitutions.find(
                            (item) =>
                              Number(item.id) ===
                              Number(product.unitInstitutionId),
                          );
                          return unit?.shortname ?? unit?.name ?? "Unidad no configurada";
                        })()
                      }
                      title={product.name}
                      onPress={() => selectProduct(product)}
                    />
                  ))}
                </div>
              )}
            </section>

            {selectedProduct && (
              <>
                <div className="border-t border-default-200" />

                <section>
                  <StepHeader
                    description={`${selectedProduct.name} · ${
                      selectedUnit?.name ?? "Unidad no configurada"
                    }`}
                    step={2}
                    title="Selecciona la forma de pago"
                  />

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {paymentTypes.map((payment) => {
                      const selected = String(payment.id) === paymentTypeId;

                      return (
                        <button
                          key={payment.id}
                          className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left transition ${
                            selected
                              ? "border-green-500 bg-green-100 dark:bg-green-950"
                              : "border-default-200"
                          } ${loading ? "cursor-not-allowed opacity-60" : "hover:border-green-400"}`}
                          disabled={loading}
                          type="button"
                          onClick={() => selectPayment(payment)}
                        >
                          <span className="font-semibold">{payment.name}</span>
                          <span className="text-xs text-default-500">
                            {payment.shortname}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {selectedProduct && selectedPayment && (
              <>
                <div className="border-t border-default-200" />

                <section>
                  <StepHeader
                    description={
                      isQr
                        ? "El QR se genera ahora y la venta se acredita cuando BCB confirme el pago."
                        : isCash
                          ? "La venta y el voucher se generan al confirmar el pago."
                          : "La venta y el voucher se generan al confirmar el depósito."
                    }
                    step={3}
                    title="Completa los datos del pago"
                  />

                  <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                    <Card className="border border-default-200">
                      <Card.Header>
                        <Card.Title>Pago</Card.Title>
                      </Card.Header>
                      <Card.Content className="flex flex-col gap-3">
                        <div>
                          <Label htmlFor="total">Total a pagar</Label>
                          <Input
                            disabled
                            id="total"
                            value={`${currencySymbol} ${total.toFixed(2)}`}
                          />
                        </div>

                        {isCash && (
                          <>
                            <div>
                              <Label htmlFor="paying">Cuánto está pagando</Label>
                              <Input
                                disabled={loading}
                                id="paying"
                                inputMode="decimal"
                                value={
                                  receivedAmount === 0
                                    ? ""
                                    : String(receivedAmount)
                                }
                                onChange={(event) => {
                                  const sanitized = event.target.value
                                    .replace(",", ".")
                                    .replace(/[^0-9.]/g, "");
                                  setReceivedAmount(Number(sanitized) || 0);
                                }}
                              />
                            </div>
                            <div>
                              <Label htmlFor="returning">
                                Cuánto se está devolviendo
                              </Label>
                              <Input
                                disabled
                                id="returning"
                                value={`${currencySymbol} ${change.toFixed(2)}`}
                              />
                            </div>
                            {missingAmount > 0 && (
                              <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                                Falta {currencySymbol} {missingAmount.toFixed(2)}
                              </p>
                            )}
                          </>
                        )}

                        {isBank && (
                          <div>
                            <Label htmlFor="bank-receipt-number">
                              Número de Comprobante Bancario
                            </Label>
                            <Input
                              disabled={loading}
                              id="bank-receipt-number"
                              placeholder="Ingrese el número de comprobante"
                              value={bankReceiptNumber}
                              onChange={(event) =>
                                setBankReceiptNumber(event.target.value)
                              }
                            />
                          </div>
                        )}

                        {isQr && (
                          <p className="rounded-xl bg-yellow-100 p-3 text-sm text-yellow-800 dark:bg-yellow-950 dark:text-yellow-200">
                            La venta quedará PENDIENTE hasta que BCB confirme el
                            pago. El voucher se emitirá automáticamente cuando se
                            acredite.
                          </p>
                        )}
                      </Card.Content>
                    </Card>

                    <Card className="border border-default-200">
                      <Card.Header>
                        <Card.Title>Datos de quien paga</Card.Title>
                      </Card.Header>
                      <Card.Content className="flex flex-col gap-3">
                        <div>
                          <Label htmlFor="client-name">Nombre de quien paga</Label>
                          <Input
                            disabled={loading}
                            id="client-name"
                            value={clientName}
                            onChange={(event) => setClientName(event.target.value)}
                          />
                        </div>
                        <div>
                          <Label htmlFor="client-ci">CI de quien paga</Label>
                          <Input
                            disabled={loading}
                            id="client-ci"
                            value={clientIdentityCard}
                            onChange={(event) =>
                              setClientIdentityCard(event.target.value)
                            }
                          />
                        </div>
                      </Card.Content>
                    </Card>
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    <p className="text-xs text-default-500">
                      {isQr
                        ? "El botón genera el QR; la venta se confirma cuando BCB recibe el pago."
                        : "Al confirmar se registra la venta y se emite el voucher."}
                    </p>
                    <Button
                      isDisabled={
                        loading ||
                        !can("sales", "write") ||
                        !selectedProduct ||
                        !selectedPayment ||
                        !selectedUnit
                      }
                      isPending={loading}
                      variant="primary"
                      onClick={() => {
                        if (validate()) setOpenConfirm(true);
                      }}
                    >
                      {isQr ? "GENERAR QR" : "REALIZAR VENTA"}
                    </Button>
                  </div>
                </section>
              </>
            )}

            {!selectedProduct && (
              <p className="rounded-xl bg-default-100 p-3 text-sm text-default-500">
                Primero selecciona un folder para continuar con la forma de pago.
              </p>
            )}
          </div>
        </Card>
      </div>

      <ModalAlert
        cancelText="Cancelar"
        confirmText={isQr ? "Sí, generar QR" : "Sí, realizar venta"}
        isOpen={openConfirm}
        loading={loading}
        message={
          selectedProduct
            ? isQr
              ? `Se generará el QR de ${selectedProduct.name} por ${currencySymbol} ${total.toFixed(2)}.`
              : `Se realizará la venta de ${selectedProduct.name} por ${currencySymbol} ${total.toFixed(2)}.`
            : "¿Desea continuar?"
        }
        title={isQr ? "Generar QR" : "Realizar venta"}
        onClose={() => setOpenConfirm(false)}
        onConfirm={() => {
          setOpenConfirm(false);
          void createSale();
        }}
      />

      <ModalAlert
        cancelText="Registrar otra"
        confirmText="Ver ventas"
        isOpen={createdVoucher !== null}
        message={`Venta #${createdSaleCode}. Unidad: ${selectedUnit?.name ?? "—"}. Voucher emitido: ${createdVoucher?.code ?? ""}.`}
        title="Venta registrada"
        onClose={closeSuccess}
        onConfirm={() => {
          closeSuccess();
          router.push(`/${uuid}/sales`);
        }}
      />

      <QrPaymentModal
        qr={createdQr}
        refreshing={qrRefreshing}
        onClose={() => setCreatedQr(null)}
        onGoToSales={() => router.push(`/${uuid}/sales`)}
        onRefresh={() => void refreshQr()}
      />
    </>
  );
}
