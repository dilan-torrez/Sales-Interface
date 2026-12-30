"use client";

interface Props {
  base64: string;
}

export const ViewerQr = ({ base64 }: Props) => {
  if (!base64) return null;

  return (
    <div className="relative h-full w-full">
      {/* Imagen directa para evitar optimización/recompresión del QR. */}
      <img
        alt="Código QR"
        className="h-full w-full object-contain"
        src={`data:image/png;base64,${base64}`}
        style={{ imageRendering: "pixelated" }}
      />
    </div>
  );
};
