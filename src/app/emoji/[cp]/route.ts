import iconos from "@iconify-json/fluent-emoji-flat/icons.json";
import porEmoji from "unicode-emoji-json/data-by-emoji.json";

type Icono = { body?: string; width?: number; height?: number; parent?: string; hFlip?: boolean };
const set = iconos as unknown as { icons: Record<string, Icono>; aliases?: Record<string, Icono>; width: number; height: number };
const datos = porEmoji as Record<string, { slug: string }>;

function svgDe(emoji: string): string | null {
  const dato = datos[emoji] ?? datos[emoji.replace(/\uFE0F/g, "")] ?? datos[`${emoji}\uFE0F`];
  if (!dato) return null;
  const nombre = dato.slug.replace(/_/g, "-");
  const alias = set.aliases?.[nombre];
  const icono = set.icons[alias?.parent ?? nombre];
  if (!icono) return null;
  const w = icono.width ?? set.width;
  const h = icono.height ?? set.height;
  const cuerpo = alias?.hFlip ? `<g transform="translate(${w} 0) scale(-1 1)">${icono.body}</g>` : icono.body;
  if (!cuerpo) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${cuerpo}</svg>`;
}

// Fluent Emoji (MIT); si no está, el emoji del sistema dentro del SVG.
export async function GET(_: Request, { params }: { params: Promise<{ cp: string }> }) {
  const { cp } = await params;
  const hex = cp.replace(/\.svg$/, "").split("-");
  if (hex.length > 10 || !hex.every((h) => /^[0-9a-f]{2,6}$/.test(h))) return new Response(null, { status: 404 });
  const emoji = String.fromCodePoint(...hex.map((h) => parseInt(h, 16)));
  const svg =
    svgDe(emoji) ??
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><text x="16" y="26" font-size="26" text-anchor="middle">${emoji.replace(/[<>&]/g, "")}</text></svg>`;
  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
