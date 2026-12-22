-- current_date en hora argentina: los cortes de mes y los vencimientos de fijos no se corren 3 horas.
do $$ begin
  execute format('alter database %I set timezone = %L', current_database(), 'America/Argentina/Buenos_Aires');
end $$;

-- Meta: cuánto necesito por mes y si voy en ritmo (lógica en la base, no en la UI).
-- Si todavía no hay 3 meses de historia (ritmo_real null), se compara contra el plan (ahorro_planeado).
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
       end as en_ritmo
from base b;
