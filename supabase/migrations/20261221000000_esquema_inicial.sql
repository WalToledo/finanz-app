-- =====================================================================
-- 💰 Finanzas — esquema para Supabase (Postgres)
-- Se aplica con `supabase db push` (o pegándolo en Supabase → SQL Editor).
-- Cada tabla tiene user_id + RLS: solo vos ves y tocás tus datos.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- TIPOS
create type moneda as enum ('ARS', 'USD');

create type tipo_movimiento as enum (
  'gasto',             -- pagaste algo vos solo
  'gasto_compartido',  -- pagaste algo entre varios (mi_parte = lo tuyo)
  'ingreso',           -- sueldo, freelance, viejos, otros
  'transferencia',     -- entre tus cuentas o compra/venta de dólares
  'preste',            -- le prestaste plata a alguien
  'me_devolvieron',    -- alguien te devuelve
  'debo',              -- otro pagó algo tuyo (cuenta como gasto, no mueve tus cuentas)
  'le_pague',          -- le devolvés a alguien
  'ajuste',            -- arqueo: diferencia entre lo contado y lo registrado
  'saldo_inicial'
);

create type tipo_categoria as enum ('gasto', 'ingreso');
create type estado_cobro as enum ('pendiente', 'cobrado');

-- ---------------------------------------------------------------- CATÁLOGOS
create table cuentas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid(),
  nombre     text not null,
  moneda     moneda not null,
  icono      text,
  orden      int not null default 0,
  activa     boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, nombre)
);

create table categorias (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid(),
  nombre     text not null,
  tipo       tipo_categoria not null,
  icono      text,
  color      text,
  orden      int not null default 0,
  activa     boolean not null default true,
  unique (user_id, nombre, tipo)
);

create table personas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid(),
  nombre     text not null,
  activa     boolean not null default true,
  unique (user_id, nombre)
);

create table clientes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid(),
  nombre     text not null,
  unique (user_id, nombre)
);

create table gastos_fijos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid(),
  nombre        text not null,
  monto_aprox   numeric(14,2),
  dia_pago      int check (dia_pago between 1 and 31),
  cuenta_id     uuid references cuentas(id),
  categoria_id  uuid references categorias(id),
  activo        boolean not null default true
);

-- ---------------------------------------------------------------- MOVIMIENTOS
create table movimientos (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid(),
  fecha              date not null default current_date,
  tipo               tipo_movimiento not null,
  monto              numeric(14,2) not null,         -- lo que se movió (en compartido: el total)
  moneda             moneda not null,
  cuenta_id          uuid references cuentas(id),     -- null solo en 'debo'
  categoria_id       uuid references categorias(id),  -- gasto: categoría / ingreso: fuente
  mi_parte           numeric(14,2),                   -- solo gasto_compartido
  cuenta_destino_id  uuid references cuentas(id),     -- solo transferencia
  monto_destino      numeric(14,2),                   -- transferencia entre monedas
  cliente_id         uuid references clientes(id),    -- ingresos freelance
  gasto_fijo_id      uuid references gastos_fijos(id),
  detalle            text,
  created_at         timestamptz not null default now(),

  constraint monto_positivo check (tipo = 'ajuste' or monto > 0),
  constraint cuenta_requerida check (tipo = 'debo' or cuenta_id is not null),
  constraint compartido_ok check (
    tipo <> 'gasto_compartido' or (mi_parte is not null and mi_parte >= 0 and mi_parte <= monto)),
  constraint transferencia_ok check (
    tipo <> 'transferencia' or (cuenta_destino_id is not null and cuenta_destino_id <> cuenta_id)),
  constraint categoria_requerida check (
    tipo not in ('gasto', 'gasto_compartido', 'ingreso', 'debo') or categoria_id is not null)
);

-- Con quién es cada movimiento y por cuánto.
-- gasto_compartido: una fila por persona con lo que te debe (permite partes desiguales).
-- preste / me_devolvieron / debo / le_pague: una fila con la persona y el monto.
create table movimiento_personas (
  movimiento_id uuid not null references movimientos(id) on delete cascade,
  persona_id    uuid not null references personas(id),
  user_id       uuid not null default auth.uid(),
  monto         numeric(14,2) not null check (monto > 0),
  primary key (movimiento_id, persona_id)
);

create index on movimientos (user_id, fecha desc);
create index on movimientos (user_id, tipo);
create index on movimiento_personas (persona_id);

-- La moneda del movimiento tiene que coincidir con la de la cuenta.
create or replace function chequear_moneda() returns trigger language plpgsql as $$
begin
  if new.cuenta_id is not null and
     (select moneda from cuentas where id = new.cuenta_id) <> new.moneda then
    raise exception 'La moneda % no coincide con la de la cuenta', new.moneda;
  end if;
  return new;
end $$;

create trigger movimientos_moneda before insert or update on movimientos
  for each row execute function chequear_moneda();

-- ---------------------------------------------------------------- COBROS Y META
create table cobros (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null default auth.uid(),
  fecha                  date not null default current_date,
  cliente_id             uuid not null references clientes(id),
  trabajo                text not null,
  monto                  numeric(14,2) not null check (monto > 0),
  moneda                 moneda not null default 'ARS',
  estado                 estado_cobro not null default 'pendiente',
  movimiento_id          uuid references movimientos(id) on delete set null  -- el ingreso generado al cobrar
);

create table metas (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid(),
  nombre           text not null,
  objetivo         numeric(14,2) not null,
  moneda           moneda not null default 'USD',
  fecha_limite     date not null,
  ahorro_planeado  numeric(14,2),        -- cuánto pensás ahorrar por mes
  activa           boolean not null default true
);

-- Marcar un cobro como cobrado crea el ingreso en una sola transacción.
create or replace function cobrar(p_cobro uuid, p_cuenta uuid, p_fecha date default current_date)
returns uuid language plpgsql security invoker as $$
declare
  c cobros%rowtype;
  v_mov uuid;
  v_cat uuid;
begin
  select * into c from cobros where id = p_cobro and estado = 'pendiente';
  if not found then raise exception 'Cobro inexistente o ya cobrado'; end if;
  select id into v_cat from categorias
    where user_id = c.user_id and tipo = 'ingreso' and nombre = 'Freelance' limit 1;
  insert into movimientos (user_id, fecha, tipo, monto, moneda, cuenta_id, categoria_id, cliente_id, detalle)
    values (c.user_id, p_fecha, 'ingreso', c.monto, c.moneda, p_cuenta, v_cat, c.cliente_id, 'Cobro: ' || c.trabajo)
    returning id into v_mov;
  update cobros set estado = 'cobrado', movimiento_id = v_mov where id = p_cobro;
  return v_mov;
end $$;

-- ---------------------------------------------------------------- VISTAS
-- security_invoker: las vistas respetan el RLS de quien consulta.

-- Efecto de cada movimiento en cada cuenta (una fila por cuenta afectada)
create view v_asientos with (security_invoker = true) as
select m.user_id, m.id as movimiento_id, m.fecha, m.cuenta_id,
       case
         when m.tipo in ('ingreso', 'me_devolvieron', 'saldo_inicial', 'ajuste') then m.monto
         when m.tipo in ('gasto', 'gasto_compartido', 'preste', 'le_pague', 'transferencia') then -m.monto
         else 0
       end as importe
from movimientos m where m.cuenta_id is not null
union all
select m.user_id, m.id, m.fecha, m.cuenta_destino_id, coalesce(m.monto_destino, m.monto)
from movimientos m where m.tipo = 'transferencia';

create view v_saldos with (security_invoker = true) as
select c.user_id, c.id as cuenta_id, c.nombre, c.moneda, c.icono, c.orden,
       coalesce(sum(a.importe), 0)::numeric(14,2) as saldo
from cuentas c
left join v_asientos a on a.cuenta_id = c.id
where c.activa
group by c.id;

-- Gasto "real" para estadísticas: tu parte en compartidos, y 'debo' cuenta como gasto.
create view v_gastos with (security_invoker = true) as
select m.user_id, m.id as movimiento_id, m.fecha, date_trunc('month', m.fecha)::date as mes,
       m.moneda, m.categoria_id,
       case when m.tipo = 'gasto_compartido' then m.mi_parte else m.monto end as importe
from movimientos m
where m.tipo in ('gasto', 'gasto_compartido', 'debo');

create view v_resumen_mensual with (security_invoker = true) as
with ing as (
  select user_id, date_trunc('month', fecha)::date as mes, moneda, sum(monto) as total
  from movimientos where tipo = 'ingreso' group by 1, 2, 3
), gas as (
  select user_id, mes, moneda, sum(importe) as total from v_gastos group by 1, 2, 3
), base as (
  select user_id, mes, moneda from ing union select user_id, mes, moneda from gas
)
select b.user_id, b.mes, b.moneda,
       coalesce(i.total, 0)::numeric(14,2) as ingresos,
       coalesce(g.total, 0)::numeric(14,2) as gastos,
       (coalesce(i.total, 0) - coalesce(g.total, 0))::numeric(14,2) as resultado,
       case when coalesce(i.total, 0) = 0 then null
            else round((coalesce(i.total, 0) - coalesce(g.total, 0)) / i.total, 4) end as tasa_ahorro
from base b
left join ing i using (user_id, mes, moneda)
left join gas g using (user_id, mes, moneda);

create view v_gastos_por_categoria with (security_invoker = true) as
select g.user_id, g.mes, g.moneda, c.id as categoria_id, c.nombre, c.icono, c.color,
       sum(g.importe)::numeric(14,2) as total
from v_gastos g join categorias c on c.id = g.categoria_id
group by g.user_id, g.mes, g.moneda, c.id;

-- Variación neta de tus dólares por mes (sin saldo inicial): lo que de verdad ahorraste.
create view v_ahorro_usd_mensual with (security_invoker = true) as
select a.user_id, date_trunc('month', a.fecha)::date as mes, sum(a.importe)::numeric(14,2) as ahorro
from v_asientos a
join cuentas c on c.id = a.cuenta_id and c.moneda = 'USD'
join movimientos m on m.id = a.movimiento_id and m.tipo <> 'saldo_inicial'
group by 1, 2;

-- Deudas: positivo = te debe, negativo = le debés.
create view v_deudas with (security_invoker = true) as
select p.user_id, p.id as persona_id, p.nombre, m.moneda,
       sum(case
             when m.tipo in ('gasto_compartido', 'preste') then mp.monto
             when m.tipo = 'me_devolvieron' then -mp.monto
             when m.tipo = 'debo' then -mp.monto
             when m.tipo = 'le_pague' then mp.monto
           end)::numeric(14,2) as saldo
from personas p
join movimiento_personas mp on mp.persona_id = p.id
join movimientos m on m.id = mp.movimiento_id
group by p.user_id, p.id, m.moneda;

create view v_gastos_fijos_mes with (security_invoker = true) as
select f.user_id, f.id, f.nombre, f.monto_aprox, f.dia_pago,
       exists (select 1 from movimientos m
               where m.gasto_fijo_id = f.id
                 and date_trunc('month', m.fecha) = date_trunc('month', current_date)) as pagado,
       case
         when exists (select 1 from movimientos m where m.gasto_fijo_id = f.id
                      and date_trunc('month', m.fecha) = date_trunc('month', current_date)) then 'pagado'
         when f.dia_pago is not null and extract(day from current_date) > f.dia_pago then 'vencido'
         else 'pendiente'
       end as estado
from gastos_fijos f where f.activo;

create view v_meta with (security_invoker = true) as
with ahorrado as (
  select user_id, moneda, sum(saldo) as total from v_saldos group by 1, 2
), ritmo as (
  select user_id, avg(ahorro) as promedio from v_ahorro_usd_mensual
  where mes >= date_trunc('month', current_date) - interval '3 months'
    and mes <  date_trunc('month', current_date)
  group by 1
)
select mt.*, coalesce(a.total, 0)::numeric(14,2) as ahorrado,
       least(coalesce(a.total, 0) / mt.objetivo, 1)::numeric(6,4) as progreso,
       greatest(mt.objetivo - coalesce(a.total, 0), 0)::numeric(14,2) as falta,
       greatest((extract(year from mt.fecha_limite) - extract(year from current_date)) * 12
                + extract(month from mt.fecha_limite) - extract(month from current_date), 0)::int as meses_restantes,
       r.promedio::numeric(14,2) as ritmo_real
from metas mt
left join ahorrado a on a.user_id = mt.user_id and a.moneda = mt.moneda
left join ritmo r on r.user_id = mt.user_id
where mt.activa;

-- ---------------------------------------------------------------- RLS
do $$
declare t text;
begin
  foreach t in array array['cuentas','categorias','personas','clientes','gastos_fijos',
                           'movimientos','movimiento_personas','cobros','metas']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "solo el dueño" on %I for all
                    using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
