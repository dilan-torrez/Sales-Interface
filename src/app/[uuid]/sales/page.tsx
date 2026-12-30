"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Card, toast } from "@heroui/react";

import {
  postCreateVoucher,
  postGenerateQr,
  getPersonSales,
  getQrStatus,
  getSalesWithCorrelatives,
} from "@/api";
import {
  ButtonPrint,
  CopyButton,
  EmptyContent,
  QrPaymentModal,
} from "@/components";
import { useSales } from "@/context";
import { QrPaymentInfo, SaleDetail, SaleRecord } from "@/utils/interfaces";
import { usePermissions } from "@/utils/context/PermissionContext";

function stateClassName(state: SaleRecord["state"]) {
  if (state === "PAGADO") {
    return "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200";
  }
  if (state === "PENDIENTE") {
    return "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-200";
  }
  return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200";
}

export default function Page() {
  const { person, paymentTypes } = useSales();
  const { can } = usePermissions();

  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [details, setDetails] = useState<Record<string, SaleDetail>>({});
  const [loading, setLoading] = useState(false);
  const [issuingId, setIssuingId] = useState<string | number | null>(null);
  const [openingQrId, setOpeningQrId] = useState<string | number | null>(null);
  const [activeQr, setActiveQr] = useState<QrPaymentInfo | null>(null);
  const [qrRefreshing, setQrRefreshing] = useState(false);
  const [qrGenerating, setQrGenerating] = useState(false);
  const [printingId, setPrintingId] = useState<string | number | null>(null);

  const getSales = async () => {
    try {
      setLoading(true);

      const [salesResult, reportResult] = await Promise.all([
        getPersonSales(person.id),
        getSalesWithCorrelatives(),
      ]);

      if (salesResult.error) {
        toast.danger(salesResult.message || "No se pudieron obtener las ventas");
        return;
      }

      if (reportResult.error) {
        toast.danger(
          reportResult.message || "No se pudo obtener el detalle de las ventas",
        );
      }

      const detailMap = new Map<string, SaleDetail>();

      for (const detail of (reportResult.data ?? []) as SaleDetail[]) {
        detailMap.set(String(detail.sale_id), detail);
      }

      setSales(salesResult.data ?? []);
      setDetails(Object.fromEntries(detailMap));
    } finally {
      setLoading(false);
    }
  };

  const refreshQr = async (silent = false) => {
    if (!activeQr?.saleId || qrRefreshing) return;
    try {
      setQrRefreshing(true);
      const result = await getQrStatus({ saleId: activeQr.saleId });
      if (result.error) {
        if (!silent) {
          toast.danger(result.message || "No se pudo actualizar el QR");
        }
        return;
      }
      if (result.data) {
        setActiveQr((current) =>
          current ? { ...current, ...result.data } : result.data,
        );
      }
    } finally {
      setQrRefreshing(false);
    }
  };

  const generateQr = async () => {
    if (!activeQr?.saleId || qrGenerating) return;
    try {
      setQrGenerating(true);
      const result = await postGenerateQr(activeQr.saleId);
      if (result.error) {
        toast.danger(result.message || "No se pudo generar el QR");
        return;
      }
      setActiveQr(result.data);
      toast.success("QR generado correctamente");
      await getSales();
    } finally {
      setQrGenerating(false);
    }
  };

  const openQr = async (saleId: string | number) => {
    try {
      setOpeningQrId(saleId);
      const result = await getQrStatus({ saleId });
      if (result.error) {
        toast.danger(result.message || "No se pudo obtener el QR");
        return;
      }
      if (result.data) setActiveQr(result.data);
    } finally {
      setOpeningQrId(null);
    }
  };

  const handlePrint = async (saleId: string | number) => {
    try {
      setPrintingId(saleId);
      const response = await fetch(`/api/sales/voucher/${saleId}`, {
        cache: "no-store",
      });

      if (!response.ok) {
        toast.danger("No se pudo generar el PDF");
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const iframe = document.createElement("iframe");

      iframe.style.position = "fixed";
      iframe.style.width = "1px";
      iframe.style.height = "1px";
      iframe.style.opacity = "0";
      iframe.style.pointerEvents = "none";
      iframe.src = url;

      iframe.onload = () => {
        const win = iframe.contentWindow;
        if (!win) return;
        win.focus();
        setTimeout(() => win.print(), 500);
      };

      document.body.appendChild(iframe);
    } catch {
      toast.danger("Error al imprimir el PDF");
    } finally {
      setPrintingId(null);
    }
  };

  const emitVoucher = async (saleId: string | number) => {
    try {
      setIssuingId(saleId);
      const { error, message } = await postCreateVoucher(saleId);

      if (error) {
        toast.danger(message || "No se pudo emitir el voucher");
        return;
      }

      toast.success("Voucher emitido correctamente");
      await getSales();
    } finally {
      setIssuingId(null);
    }
  };

  useEffect(() => {
    void getSales();
  }, [person.id]);

  useEffect(() => {
    if (!activeQr?.saleId || !activeQr.qrStatus) return;
    if (["PAGADO", "EXPIRADO", "RECHAZADO"].includes(activeQr.qrStatus)) {
      return;
    }
    const interval = setInterval(() => {
      void refreshQr(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [activeQr?.saleId, activeQr?.qrStatus]);

  const summary = useMemo(() => {
    const paid = sales.filter((sale) => sale.state === "PAGADO").length;
    const pending = sales.filter((sale) => sale.state === "PENDIENTE").length;
    const expired = sales.filter((sale) => sale.state === "EXPIRADO").length;

    return { paid, pending, expired };
  }, [sales]);

  return (
    <div className="flex h-full w-full flex-col gap-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Card className="border border-default-200">
          <Card.Content className="flex flex-col gap-1">
            <span className="text-xs text-default-500">Total</span>
            <span className="text-2xl font-bold">{sales.length}</span>
          </Card.Content>
        </Card>
        <Card className="border border-default-200">
          <Card.Content className="flex flex-col gap-1">
            <span className="text-xs text-default-500">Pagadas</span>
            <span className="text-2xl font-bold text-green-700">
              {summary.paid}
            </span>
          </Card.Content>
        </Card>
        <Card className="border border-default-200">
          <Card.Content className="flex flex-col gap-1">
            <span className="text-xs text-default-500">Pendientes</span>
            <span className="text-2xl font-bold text-yellow-700">
              {summary.pending}
            </span>
          </Card.Content>
        </Card>
        <Card className="border border-default-200">
          <Card.Content className="flex flex-col gap-1">
            <span className="text-xs text-default-500">Expiradas</span>
            <span className="text-2xl font-bold text-red-700">
              {summary.expired}
            </span>
          </Card.Content>
        </Card>
      </div>

      {loading && sales.length === 0 ? (
        <EmptyContent text="CARGANDO VENTAS..." />
      ) : sales.length === 0 ? (
        <EmptyContent text="ESTA PERSONA AÚN NO TIENE VENTAS" />
      ) : (
        <div className="flex flex-col gap-2 overflow-y-auto pr-1">
          {sales.map((sale) => {
            const detail = details[String(sale.id)];
            const paymentType = paymentTypes.find(
              (payment) => Number(payment.id) === sale.paymentTypeId,
            );
            const voucherCode = detail?.voucher_code;
            const canEmitVoucher =
              sale.state === "PAGADO" &&
              !voucherCode &&
              can("sales", "write");
            const canViewQr =
              sale.state === "PENDIENTE" &&
              paymentType?.shortname === "QR";

            return (
              <Card
                key={sale.id}
                className="w-full border-2"
              >
                <Card.Header className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <Card.Title className="text-lg">
                      {detail?.product_name ?? `Producto #${sale.productId}`}
                    </Card.Title>
                    <Card.Description>
                      Venta #{sale.id} · {detail?.unit_institution_name ?? `Unidad #${sale.unitInstitutionId}`}
                    </Card.Description>
                  </div>
                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${stateClassName(
                      sale.state,
                    )}`}
                  >
                    {sale.state}
                  </span>
                </Card.Header>

                <Card.Content className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <p className="text-xs text-default-500">Producto</p>
                    <p className="font-semibold">
                      {detail?.product_code ?? "—"} ·{" "}
                      {detail?.product_name ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-default-500">Unidad</p>
                    <p className="font-semibold">
                      {detail?.unit_institution_name ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-default-500">Forma de pago</p>
                    <p className="font-semibold">
                      {paymentType?.name ?? `Pago #${sale.paymentTypeId}`}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-default-500">
                      Correlativo producto
                    </p>
                    <p className="font-semibold">
                      {detail?.product_correlative_number ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-default-500">Voucher</p>
                    <div className="flex items-center gap-1">
                      <p className="font-semibold">{voucherCode ?? "Sin emitir"}</p>
                      {voucherCode && <CopyButton text={voucherCode} />}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-default-500">
                      Correlativo voucher
                    </p>
                    <p className="font-semibold">
                      {detail?.voucher_correlative_number ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-default-500">
                      Afiliado / relacionado
                    </p>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold">
                        NUP: {detail?.person_nup ?? sale.personNup ?? "—"}
                      </span>
                      <span className="text-xs">
                        CI:{" "}
                        {detail?.person_identity_card ??
                          sale.personIdentityCard ??
                          "—"}
                      </span>
                      <span className="text-xs">
                        {detail?.person_full_name ??
                          sale.personFullName ??
                          "—"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-default-500">Pagador</p>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold">
                        {detail?.client_name ?? sale.clientName ?? "—"}
                      </span>
                      <span className="text-xs">
                        CI:{" "}
                        {detail?.client_identity_card ??
                          sale.clientIdentityCard ??
                          "—"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-default-500">Monto</p>
                    <p className="font-semibold">
                      {detail?.voucher_amount ?? detail?.product_price ?? "—"}{" "}
                      {detail?.voucher_amount || detail?.product_price
                        ? "Bs"
                        : ""}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-default-500">Fecha</p>
                    <p className="font-semibold">
                      {sale.createdAt
                        ? new Date(sale.createdAt).toLocaleString("es-BO")
                        : "—"}
                    </p>
                  </div>
                </Card.Content>

                {(canEmitVoucher || canViewQr || (voucherCode && can("sales", "read"))) && (
                  <Card.Footer className="flex gap-2">
                    {canViewQr && (
                      <Button
                        isPending={openingQrId === sale.id}
                        variant="secondary"
                        onClick={() => openQr(sale.id)}
                      >
                        Ver QR
                      </Button>
                    )}
                    {canEmitVoucher && (
                      <Button
                        isPending={issuingId === sale.id}
                        variant="secondary"
                        onClick={() => emitVoucher(sale.id)}
                      >
                        Emitir voucher
                      </Button>
                    )}
                    {voucherCode && can("sales", "read") && (
                      <ButtonPrint
                        isPending={printingId === sale.id}
                        onPress={() => void handlePrint(sale.id)}
                      />
                    )}
                  </Card.Footer>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <QrPaymentModal
        qr={activeQr}
        generating={qrGenerating}
        refreshing={qrRefreshing}
        onClose={() => setActiveQr(null)}
        onGenerate={() => void generateQr()}
        onGoToSales={() => setActiveQr(null)}
        onRefresh={() => void refreshQr()}
      />
    </div>
  );
}
