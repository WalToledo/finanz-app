import { enviarAvisos } from "@/lib/push";

// Lo llama Vercel Schedules (vercel.json). Ruta pública: solo con el CRON_SECRET.
export async function GET(request: Request, { params }: RouteContext<"/api/cron/[tipo]">) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || request.headers.get("authorization") !== `Bearer ${secreto}`) {
    return new Response("No autorizado", { status: 401 });
  }
  const { tipo } = await params;
  if (tipo !== "semanal" && tipo !== "diario") return new Response("No existe", { status: 404 });
  return Response.json(await enviarAvisos(tipo));
}
