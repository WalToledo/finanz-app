import type { Icon } from "@phosphor-icons/react";
import {
  ArrowDownLeft,
  ArrowsLeftRight,
  ArrowUDownLeft,
  ArrowUpRight,
  Flag,
  HandCoins,
  Handshake,
  Receipt,
  Scales,
  UsersThree,
} from "@phosphor-icons/react/ssr";

/** Ícono (línea, monocromo) de cada tipo de movimiento. Sin estado: sirve en servidor y en cliente. */
const ICONOS: Record<string, Icon> = {
  gasto: ArrowUpRight,
  gasto_compartido: UsersThree,
  ingreso: ArrowDownLeft,
  transferencia: ArrowsLeftRight,
  preste: HandCoins,
  me_devolvieron: ArrowUDownLeft,
  debo: Receipt,
  le_pague: Handshake,
  arqueo: Scales,
  ajuste: Scales,
  saldo_inicial: Flag,
};

export function IconoTipo({ tipo, size = 22, className }: { tipo: string; size?: number; className?: string }) {
  const I = ICONOS[tipo] ?? ArrowsLeftRight;
  return <I aria-hidden size={size} className={className} />;
}

/** Lo que va en la fila de una lista: el emoji de la categoría o, si no tiene, el ícono del tipo. */
export const iconoMovimiento = (m: { icono: string | null; tipo: string }) => m.icono ?? <IconoTipo tipo={m.tipo} />;
