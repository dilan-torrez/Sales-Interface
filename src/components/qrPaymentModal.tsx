"use client";

import { Button, Modal } from "@heroui/react";

import { QrPaymentInfo } from "@/utils/interfaces";
import { ViewerQr } from "./viewerQr";

interface Props {
  qr: QrPaymentInfo | null;
  refreshing?: boolean;
  generating?: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onGenerate?: () => void;
  onGoToSales: () => void;
}

function statusClasses(status?: string) {
  if (status === "PAGADO") {
    return "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200";
  }
  if (status === "PENDIENTE") {
    return "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-200";
  }
  return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200";
}

export function QrPaymentModal({
  qr,
  refreshing = false,
  generating = false,
  onClose,
  onRefresh,
  onGenerate,
  onGoToSales,
}: Props) {
  if (!qr) return null;

  const status = qr.qrStatus ?? "PENDIENTE";
  const isFinal = ["PAGADO", "EXPIRADO", "RECHAZADO"].includes(status);

  return (
    <Modal.Backdrop
      isDismissable={false}
      isOpen={true}
      onOpenChange={onClose}
    >
      <Modal.Container>
        <Modal.Dialog className="max-w-4xl">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Pago con QR BCB</Modal.Heading>
          </Modal.Header>
          <Modal.Body>
            <div className="flex flex-col gap-4 md:flex-row">
              <div className="relative mx-auto h-[360px] w-[360px] shrink-0 rounded-2xl border-2 border-default-200 bg-white p-3 sm:h-[420px] sm:w-[420px]">
                {qr.qrImage ? (
                  <ViewerQr base64={qr.qrImage} />
                ) : (
                  <div className="flex h-full items-center justify-center text-center text-sm text-default-500">
                    QR no disponible para esta venta.
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-default-500">Estado</span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${statusClasses(
                      status,
                    )}`}
                  >
                    {status}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-default-500">Venta</span>
                  <span className="font-semibold">#{qr.saleId}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-default-500">QR</span>
                  <span className="break-all text-right font-mono text-xs">
                    {qr.qrId ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-default-500">Monto</span>
                  <span className="font-semibold">
                    {qr.currencyCode ?? "BOB"}{" "}
                    {Number(qr.amount ?? 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-default-500">Vencimiento</span>
                  <span className="font-semibold">
                    {qr.expiresAtLocal ?? qr.expiresAt ?? "—"}
                  </span>
                </div>

                {status === "PAGADO" && qr.voucher?.code && (
                  <div className="rounded-xl bg-green-100 p-3 text-green-900 dark:bg-green-950 dark:text-green-100">
                    Pago confirmado. Voucher emitido:{" "}
                    <strong>{qr.voucher.code}</strong>
                  </div>
                )}
                {status === "PAGADO" && !qr.voucher?.code && (
                  <div className="rounded-xl bg-yellow-100 p-3 text-yellow-900 dark:bg-yellow-950 dark:text-yellow-100">
                    Pago confirmado. El voucher se está emitiendo.
                  </div>
                )}
                {status === "EXPIRADO" && (
                  <div className="rounded-xl bg-red-100 p-3 text-red-900 dark:bg-red-950 dark:text-red-100">
                    El QR expiró. No se emitió voucher.
                  </div>
                )}
                {status === "RECHAZADO" && (
                  <div className="rounded-xl bg-red-100 p-3 text-red-900 dark:bg-red-950 dark:text-red-100">
                    BCB rechazó el QR. No se emitió voucher.
                  </div>
                )}
                {status === "PENDIENTE" && (
                  <p className="text-default-500">
                    Muestre este QR al cliente. La venta permanecerá pendiente
                    hasta que BCB confirme el pago.
                  </p>
                )}
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer>
            {qr.qrImage && (
              <Button
                variant="secondary"
                onPress={() => {
                  const link = document.createElement("a");
                  link.href = `data:image/png;base64,${qr.qrImage}`;
                  link.download = `qr-${qr.saleCode ?? qr.qrId ?? "venta"}.png`;
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                }}
              >
                Descargar QR
              </Button>
            )}
            <Button variant="secondary" onPress={onGoToSales}>
              Ver ventas
            </Button>
            {!qr.qrImage && !isFinal && onGenerate && (
              <Button isPending={generating} onPress={onGenerate}>
                Generar QR
              </Button>
            )}
            {!isFinal && (
              <Button isPending={refreshing} onPress={onRefresh}>
                Actualizar estado
              </Button>
            )}
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
