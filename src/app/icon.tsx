import { iconoApp } from "@/lib/icono-app";

export function generateImageMetadata() {
  return [192, 512].map((lado) => ({ id: String(lado), size: { width: lado, height: lado }, contentType: "image/png" }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  return iconoApp(Number(await id));
}
