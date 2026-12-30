"use client";

import { useEffect, useState } from "react";
import { Button, Card, Input, toast } from "@heroui/react";

import { getQrAudit } from "@/api";
import { QrAuditLog } from "@/utils/interfaces";

function outcomeClass(outcome: string) {
  if (outcome === "ERROR") {
    return "text-red-700 dark:text-red-300";
  }
  if (outcome === "WARN") {
    return "text-yellow-700 dark:text-yellow-300";
  }
  return "text-green-700 dark:text-green-300";
}

export default function Page() {
  const [logs, setLogs] = useState<QrAuditLog[]>([]);
  const [saleId, setSaleId] = useState("");
  const [qrId, setQrId] = useState("");
  const [eventType, setEventType] = useState("");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<QrAuditLog | null>(null);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const filters: {
        saleId?: string;
        qrId?: string;
        eventType?: string;
        limit?: number;
      } = { limit: 300 };

      if (saleId.trim()) filters.saleId = saleId.trim();
      if (qrId.trim()) filters.qrId = qrId.trim();
      if (eventType.trim()) filters.eventType = eventType.trim();

      const result = await getQrAudit(filters);
      if (result.error) {
        toast.danger(result.message || "No se pudo obtener la auditoría QR");
        return;
      }
      setLogs(result.data ?? []);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLogs();
  }, []);

  return (
    <div className="flex h-full w-full flex-col gap-2 overflow-y-auto">
      <div>
        <h1 className="text-2xl font-bold">Auditoría QR / BCB</h1>
        <p className="text-sm text-default-500">
          Registro de generación, consulta, notificaciones, expiraciones,
          reintentos e idempotencia.
        </p>
      </div>

      <Card className="border-2">
        <Card.Content className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="text-xs text-default-500" htmlFor="audit-sale">
              Venta
            </label>
            <Input
              id="audit-sale"
              placeholder="ID de venta"
              value={saleId}
              onChange={(event) => setSaleId(event.target.value)}
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-default-500" htmlFor="audit-qr">
              QR
            </label>
            <Input
              id="audit-qr"
              placeholder="ID QR"
              value={qrId}
              onChange={(event) => setQrId(event.target.value)}
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-default-500" htmlFor="audit-event">
              Evento
            </label>
            <Input
              id="audit-event"
              placeholder="Ej. BCB_NOTIFICATION_RECEIVED"
              value={eventType}
              onChange={(event) => setEventType(event.target.value)}
            />
          </div>
          <Button isPending={loading} variant="primary" onPress={() => void loadLogs()}>
            Buscar
          </Button>
        </Card.Content>
      </Card>

      <div className="grid grid-cols-1 gap-2 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card className="border-2">
          <Card.Header>
            <Card.Title>Eventos</Card.Title>
            <Card.Description>
              {logs.length} registro(s). Haz clic en una fila para ver el detalle.
            </Card.Description>
          </Card.Header>
          <Card.Content className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-default-200 text-xs uppercase text-default-500">
                <tr>
                  <th className="px-2 py-2">Fecha</th>
                  <th className="px-2 py-2">Evento</th>
                  <th className="px-2 py-2">Resultado</th>
                  <th className="px-2 py-2">Origen</th>
                  <th className="px-2 py-2">Venta</th>
                  <th className="px-2 py-2">QR</th>
                  <th className="px-2 py-2">Error</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td className="px-2 py-6 text-center text-default-500" colSpan={7}>
                      No existen registros de auditoría.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr
                      key={String(log.id)}
                      className={`cursor-pointer border-b border-default-100 hover:bg-default-50 ${
                        selected?.id === log.id ? "bg-default-50" : ""
                      }`}
                      onClick={() => setSelected(log)}
                    >
                      <td className="px-2 py-2 whitespace-nowrap">
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleString("es-BO")
                          : "—"}
                      </td>
                      <td className="px-2 py-2 font-mono text-xs">{log.eventType}</td>
                      <td className={`px-2 py-2 font-semibold ${outcomeClass(log.outcome)}`}>
                        {log.outcome}
                      </td>
                      <td className="px-2 py-2">{log.source}</td>
                      <td className="px-2 py-2">{log.saleId ?? "—"}</td>
                      <td className="px-2 py-2 font-mono text-xs">{log.qrId ?? "—"}</td>
                      <td className="px-2 py-2 text-xs text-red-700 dark:text-red-300">
                        {log.errorCode ?? "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </Card.Content>
        </Card>

        <Card className="border-2">
          <Card.Header>
            <Card.Title>Detalle de auditoría</Card.Title>
            <Card.Description>
              Payloads y respuesta del evento seleccionado.
            </Card.Description>
          </Card.Header>
          <Card.Content className="flex flex-col gap-2">
            {!selected ? (
              <p className="text-sm text-default-500">
                Selecciona un evento para ver su detalle.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-default-500">Evento</span>
                  <span className="font-semibold">{selected.eventType}</span>
                  <span className="text-default-500">Correlación</span>
                  <span className="break-all font-mono text-xs">
                    {selected.correlationId ?? "—"}
                  </span>
                  <span className="text-default-500">Mensaje</span>
                  <span>{selected.message ?? "—"}</span>
                  <span className="text-default-500">Error</span>
                  <span className="text-red-700 dark:text-red-300">
                    {selected.errorMessage ?? selected.errorCode ?? "—"}
                  </span>
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase text-default-500">
                    Request
                  </p>
                  <pre className="max-h-64 overflow-auto rounded-xl bg-default-100 p-2 text-xs">
                    {JSON.stringify(selected.requestPayload ?? null, null, 2)}
                  </pre>
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase text-default-500">
                    Response
                  </p>
                  <pre className="max-h-64 overflow-auto rounded-xl bg-default-100 p-2 text-xs">
                    {JSON.stringify(selected.responsePayload ?? null, null, 2)}
                  </pre>
                </div>
              </>
            )}
          </Card.Content>
        </Card>
      </div>
    </div>
  );
}
