-- Fase 4: Resumen mensual y Meta. Todas las cuentas acá; la UI solo muestra.

-- Ingresos de cada mes por fuente (categoría de ingreso) y moneda.
create view v_ingresos_por_fuente as
select m.user_id, date_trunc('month', m.fecha)::date as mes, m.moneda,
       c.id as categoria_id, c.nombre, c.icono, c.color, sum(m.monto)::numeric(14,2) as total
from movimientos m join categorias c on c.id = m.categoria_id
where m.tipo = 'ingreso'
group by m.user_id, 2, m.moneda, c.id;

-- Resumen de un mes contra el anterior, por moneda. var_gastos: +0,25 = gastaste 25 % más.
create view v_resumen_comparado as
select r.user_id, r.mes, r.moneda, r.ingresos, r.gastos, r.resultado, r.tasa_ahorro,
       coalesce(a.ingresos, 0)::numeric(14,2) as ingresos_ant,
       coalesce(a.gastos, 0)::numeric(14,2) as gastos_ant,
       case when coalesce(a.gastos, 0) = 0 then null else round((r.gastos - a.gastos) / a.gastos, 4) end as var_gastos,
       case when coalesce(a.ingresos, 0) = 0 then null else round((r.ingresos - a.ingresos) / a.ingresos, 4) end as var_ingresos
from v_resumen_mensual r
left join v_resumen_mensual a
  on a.user_id = r.user_id and a.moneda = r.moneda and a.mes = (r.mes - interval '1 month')::date;

-- Los últimos 12 meses hasta p_hasta (inclusive), con ceros en los meses sin movimientos.
create or replace function evolucion_mensual(p_user uuid, p_hasta date)
returns table (mes date, gastos_ars numeric, ingresos_ars numeric, ahorro_usd numeric)
language sql stable as $$
  select s.mes::date,
         coalesce(r.gastos, 0)::numeric(14,2),
         coalesce(r.ingresos, 0)::numeric(14,2),
         coalesce(u.ahorro, 0)::numeric(14,2)
  from generate_series(date_trunc('month', p_hasta) - interval '11 months', date_trunc('month', p_hasta), interval '1 month') s(mes)
  left join v_resumen_mensual r on r.user_id = p_user and r.moneda = 'ARS' and r.mes = s.mes::date
  left join v_ahorro_usd_mensual u on u.user_id = p_user and u.mes = s.mes::date
  order by 1
$$;

-- Meta: se agregan al final la proyección con el plan y la fecha estimada al ritmo real.
create or replace view v_meta as
with ahorrado as (
  select user_id, moneda, sum(saldo) as total from v_saldos group by 1, 2
), ritmo as (
  select user_id, avg(ahorro) as promedio from v_ahorro_usd_mensual
  where mes >= date_trunc('month', current_date) - interval '3 months'
    and mes <  date_trunc('month', current_date)
  group by 1
), base as (
  select mt.*, coalesce(a.total, 0)::numeric(14,2) as ahorrado,
         least(coalesce(a.total, 0) / mt.objetivo, 1)::numeric(6,4) as progreso,
         greatest(mt.objetivo - coalesce(a.total, 0), 0)::numeric(14,2) as falta,
         greatest((extract(year from mt.fecha_limite) - extract(year from current_date)) * 12
                  + extract(month from mt.fecha_limite) - extract(month from current_date), 0)::int as meses_restantes,
         r.promedio::numeric(14,2) as ritmo_real
  from metas mt
  left join ahorrado a on a.user_id = mt.user_id and a.moneda = mt.moneda
  left join ritmo r on r.user_id = mt.user_id
  where mt.activa
)
select b.*,
       case when b.meses_restantes > 0 then round(b.falta / b.meses_restantes, 2) end::numeric(14,2) as necesario_mensual,
       case
         when b.falta = 0 then true
         when b.meses_restantes = 0 then false
         else coalesce(b.ritmo_real, b.ahorro_planeado, 0) >= b.falta / b.meses_restantes
       end as en_ritmo,
       -- Con cuánto llegás a la fecha límite si cumplís el plan.
       (b.ahorrado + coalesce(b.ahorro_planeado, 0) * b.meses_restantes)::numeric(14,2) as proyeccion_plan,
       -- Cuándo llegás si seguís al ritmo de los últimos 3 meses (null si no hay ritmo o es <= 0).
       case
         when b.falta = 0 then current_date
         when b.ritmo_real > 0 then (date_trunc('month', current_date) + ceil(b.falta / b.ritmo_real) * interval '1 month')::date
       end as fecha_estimada
from base b;

-- Serie para el gráfico de la meta: saldo real a fin de cada mes (desde el primer movimiento)
-- y, desde este mes hasta la fecha límite, la proyección con el plan y con el ritmo real.
create or replace function serie_meta(p_user uuid)
returns table (mes date, actual numeric, plan numeric, ritmo numeric)
language sql stable as $$
  with mt as (
    select * from v_meta where user_id = p_user limit 1
  ), hist as (
    select date_trunc('month', a.fecha)::date as mes, sum(a.importe) as variacion
    from v_asientos a join cuentas c on c.id = a.cuenta_id
    where a.user_id = p_user and c.moneda = (select moneda from mt)
    group by 1
  ), meses as (
    select generate_series(
             coalesce((select min(mes) from hist), date_trunc('month', current_date)::date),
             greatest((select fecha_limite from mt), current_date),
             interval '1 month')::date as mes
  ), hoy as (select date_trunc('month', current_date)::date as mes)
  select s.mes,
         case when s.mes <= (select mes from hoy)
              then (select coalesce(sum(variacion), 0) from hist h where h.mes <= s.mes) end::numeric(14,2),
         case when s.mes >= (select mes from hoy)
              then (select ahorrado + coalesce(ahorro_planeado, 0) * ((extract(year from s.mes) - extract(year from current_date)) * 12
                      + extract(month from s.mes) - extract(month from current_date)) from mt) end::numeric(14,2),
         case when s.mes >= (select mes from hoy)
              then (select ahorrado + ritmo_real * ((extract(year from s.mes) - extract(year from current_date)) * 12
                      + extract(month from s.mes) - extract(month from current_date)) from mt) end::numeric(14,2)
  from meses s
  where exists (select 1 from mt)
  order by 1
$$;
