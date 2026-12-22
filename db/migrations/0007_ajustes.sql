-- Fase 5: reglas para editar catálogos desde Ajustes.

-- Cuentas: la moneda no cambia si ya hay movimientos, y no se archiva una cuenta con plata.
create or replace function chequear_cuenta() returns trigger language plpgsql as $$
declare v_saldo numeric;
begin
  if new.moneda <> old.moneda and exists (
       select 1 from movimientos where cuenta_id = old.id or cuenta_destino_id = old.id) then
    perform falla('No podés cambiar la moneda de una cuenta que ya tiene movimientos.');
  end if;
  if old.activa and not new.activa then
    select coalesce(sum(importe), 0) into v_saldo from v_asientos where cuenta_id = old.id;
    if v_saldo <> 0 then
      perform falla(format('La cuenta tiene %s: pasala a otra cuenta antes de archivarla.', fmt_monto(v_saldo, old.moneda)));
    end if;
  end if;
  return new;
end $$;

create trigger cuentas_reglas before update on cuentas for each row execute function chequear_cuenta();

-- Gastos fijos: la cuenta y la categoría tienen que ser del mismo usuario (y la categoría, de gasto).
create or replace function chequear_fijo() returns trigger language plpgsql as $$
begin
  if new.cuenta_id is not null and not exists (
       select 1 from cuentas where id = new.cuenta_id and user_id = new.user_id) then
    perform falla('Elegí una cuenta.');
  end if;
  if new.categoria_id is not null and not exists (
       select 1 from categorias where id = new.categoria_id and user_id = new.user_id and tipo = 'gasto') then
    perform falla('Elegí una categoría de gasto.');
  end if;
  return new;
end $$;

create trigger gastos_fijos_reglas before insert or update on gastos_fijos for each row execute function chequear_fijo();

-- Una sola meta activa por usuario.
create unique index if not exists metas_una_activa on metas (user_id) where activa;

-- Gastos fijos con moneda: la de su cuenta (pesos si no tiene cuenta).
create or replace view v_gastos_fijos_mes as
select f.user_id, f.id, f.nombre, f.monto_aprox, f.dia_pago,
       exists (select 1 from movimientos m
               where m.gasto_fijo_id = f.id
                 and date_trunc('month', m.fecha) = date_trunc('month', current_date)) as pagado,
       case
         when exists (select 1 from movimientos m where m.gasto_fijo_id = f.id
                      and date_trunc('month', m.fecha) = date_trunc('month', current_date)) then 'pagado'
         when f.dia_pago is not null and extract(day from current_date) > f.dia_pago then 'vencido'
         else 'pendiente'
       end as estado,
       coalesce(c.moneda, 'ARS'::moneda) as moneda
from gastos_fijos f
left join cuentas c on c.id = f.cuenta_id
where f.activo;
