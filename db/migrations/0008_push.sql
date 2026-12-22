-- Fase 5: notificaciones Web Push a la PWA del iPhone.

create table push_suscripciones (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references "user"(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index on push_suscripciones (user_id);

-- Qué se mandó y cuándo: evita repetir un aviso (el cron puede correr dos veces) y espacia el recordatorio.
create table push_envios (
  user_id    uuid not null references "user"(id) on delete cascade,
  tipo       text not null,
  clave      text not null,  -- identifica la ocurrencia: la fecha, o fecha + gasto fijo
  enviado_en timestamptz not null default now(),
  primary key (user_id, tipo, clave)
);

-- Avisos a mandar ahora, para cada usuario con alguna suscripción.
-- p_tipo: 'semanal' (domingo 21:00) o 'diario' (recordatorio, fijos que vencen mañana y backup del 1°).
create or replace function avisos(p_tipo text)
returns table (user_id uuid, tipo text, clave text, titulo text, cuerpo text, url text)
language sql stable as $$
  with u as (select distinct ps.user_id from push_suscripciones ps)

  -- Resumen semanal: gastado en los últimos 7 días, te deben y fijos que faltan.
  select u.user_id, 'semanal', current_date::text, 'Tu semana',
         concat_ws(' · ',
           'Gastaste ' || fmt_monto(coalesce((select sum(g.importe) from v_gastos g
              where g.user_id = u.user_id and g.moneda = 'ARS' and g.fecha > current_date - 7), 0), 'ARS'),
           (select 'te deben ' || fmt_monto(sum(d.saldo), 'ARS') from v_deudas d
              where d.user_id = u.user_id and d.moneda = 'ARS' and d.saldo > 0 having sum(d.saldo) > 0),
           (select case count(*) when 0 then null when 1 then 'falta 1 fijo' else 'faltan ' || count(*) || ' fijos' end
              from v_gastos_fijos_mes f where f.user_id = u.user_id and f.estado <> 'pagado')),
         '/resumen'
  from u where p_tipo = 'semanal'

  union all
  -- Recordatorio: 3 días sin cargar nada, como mucho uno cada 3 días.
  select u.user_id, 'recordatorio', current_date::text, 'Finanzas', 'Hace 3 días que no cargás nada', '/cargar'
  from u
  where p_tipo = 'diario'
    and coalesce((select max(m.created_at) from movimientos m where m.user_id = u.user_id), '-infinity') < now() - interval '3 days'
    and not exists (select 1 from push_envios e where e.user_id = u.user_id and e.tipo = 'recordatorio'
                    and e.enviado_en > now() - interval '3 days')

  union all
  -- Gasto fijo que vence mañana y todavía no está pagado.
  select f.user_id, 'fijo', current_date::text || ':' || f.id, 'Mañana vence ' || f.nombre,
         coalesce('Unos ' || fmt_monto(f.monto_aprox, f.moneda) || '. ', '') || 'Tocá para cargarlo.',
         '/cargar?fijo=' || f.id
  from v_gastos_fijos_mes f join u on u.user_id = f.user_id
  where p_tipo = 'diario' and f.estado <> 'pagado'
    and f.dia_pago = extract(day from current_date + 1)

  union all
  -- El 1° de cada mes: backup.
  select u.user_id, 'backup', to_char(current_date, 'YYYY-MM'), 'Bajá tu backup', 'Exportá tus movimientos a CSV.', '/ajustes'
  from u where p_tipo = 'diario' and extract(day from current_date) = 1
$$;
