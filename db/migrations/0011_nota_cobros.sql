-- Nota opcional con lo que se acordó con el cliente.
alter table cobros add column if not exists nota text check (nota is null or length(nota) <= 1000);

create or replace function nuevo_cobro(p_user uuid, p jsonb) returns uuid language plpgsql as $$
declare v_cliente uuid; v_id uuid; v_monto numeric(14,2) := (p->>'monto')::numeric;
begin
  v_cliente := resolver_cliente(p_user, p->'cliente');
  if v_cliente is null then perform falla('Falta el cliente.'); end if;
  if nullif(trim(p->>'trabajo'), '') is null then perform falla('Contá qué trabajo fue.'); end if;
  if v_monto is null or v_monto <= 0 then perform falla('El monto tiene que ser mayor a cero.'); end if;
  insert into cobros (user_id, fecha, cliente_id, trabajo, nota, monto, moneda)
  values (p_user, coalesce((p->>'fecha')::date, current_date), v_cliente, trim(p->>'trabajo'), nullif(trim(p->>'nota'), ''), v_monto,
          coalesce((p->>'moneda')::moneda, 'ARS'))
  returning id into v_id;
  return v_id;
end $$;
