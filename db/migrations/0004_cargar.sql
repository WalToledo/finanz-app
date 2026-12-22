-- Fase 2 — Cargar: escrituras atómicas de movimientos, arqueo y deshacer.
-- La app las llama con el user_id de la sesión: select registrar_movimiento($1, $2::jsonb).
-- Los errores con errcode P0001 traen un mensaje para mostrarle al usuario tal cual.

-- Formato simple es-AR para textos de la base: $ 52.000,00 / US$ 1.000,50
create or replace function fmt_monto(p numeric, p_moneda moneda) returns text language sql immutable as $$
  select (case when p < 0 then '-' else '' end)
      || (case when p_moneda = 'USD' then 'US$ ' else '$ ' end)
      || translate(to_char(abs(p), 'FM999,999,999,990.00'), ',.', '.,')
$$;

create or replace function falla(p_mensaje text) returns void language plpgsql as $$
begin
  raise exception using message = p_mensaje, errcode = 'P0001';
end $$;

-- Persona por id (tiene que ser del usuario) o por nombre (se busca sin mayúsculas; si no está, se crea).
create or replace function resolver_persona(p_user uuid, j jsonb) returns uuid language plpgsql as $$
declare v_id uuid; v_nombre text := nullif(trim(j->>'nombre'), '');
begin
  if j ? 'id' and j->>'id' is not null then
    select id into v_id from personas where id = (j->>'id')::uuid and user_id = p_user;
    if v_id is null then perform falla('Esa persona no existe.'); end if;
    return v_id;
  end if;
  if v_nombre is null then perform falla('Falta la persona.'); end if;
  select id into v_id from personas where user_id = p_user and lower(nombre) = lower(v_nombre);
  if v_id is null then
    insert into personas (user_id, nombre) values (p_user, v_nombre) returning id into v_id;
  end if;
  return v_id;
end $$;

create or replace function resolver_cliente(p_user uuid, j jsonb) returns uuid language plpgsql as $$
declare v_id uuid; v_nombre text := nullif(trim(j->>'nombre'), '');
begin
  if j is null or jsonb_typeof(j) = 'null' then return null; end if;
  if j ? 'id' and j->>'id' is not null then
    select id into v_id from clientes where id = (j->>'id')::uuid and user_id = p_user;
    if v_id is null then perform falla('Ese cliente no existe.'); end if;
    return v_id;
  end if;
  if v_nombre is null then return null; end if;
  select id into v_id from clientes where user_id = p_user and lower(nombre) = lower(v_nombre);
  if v_id is null then
    insert into clientes (user_id, nombre) values (p_user, v_nombre) returning id into v_id;
  end if;
  return v_id;
end $$;

-- p: { tipo, fecha?, monto, cuenta_id?, moneda? (solo debo), categoria_id?, mi_parte?, cuenta_destino_id?,
--      monto_destino?, cliente? {id|nombre}, gasto_fijo_id?, detalle?, personas? [{id|nombre, monto?}] }
create or replace function registrar_movimiento(p_user uuid, p jsonb) returns uuid language plpgsql as $$
declare
  v_tipo tipo_movimiento := (p->>'tipo')::tipo_movimiento;
  v_monto numeric(14,2) := (p->>'monto')::numeric;
  v_fecha date := coalesce((p->>'fecha')::date, current_date);
  v_cuenta uuid; v_destino uuid; v_categoria uuid; v_cliente uuid; v_fijo uuid;
  v_mi_parte numeric(14,2); v_monto_destino numeric(14,2);
  v_moneda moneda; v_moneda_destino moneda; v_cat_tipo tipo_categoria;
  v_personas jsonb := coalesce(p->'personas', '[]'::jsonb);
  v_mov uuid; v_persona uuid; v_parte numeric(14,2); v_suma numeric(14,2) := 0; v_ids uuid[] := '{}';
  item jsonb;
begin
  if v_tipo in ('ajuste', 'saldo_inicial') then perform falla('Ese tipo no se carga desde acá.'); end if;
  if v_monto is null or v_monto <= 0 then perform falla('El monto tiene que ser mayor a cero.'); end if;

  -- Cuenta (todas menos debo, que no mueve tus cuentas)
  if v_tipo <> 'debo' then
    select id, moneda into v_cuenta, v_moneda from cuentas
      where id = (p->>'cuenta_id')::uuid and user_id = p_user;
    if v_cuenta is null then perform falla('Elegí una cuenta.'); end if;
  else
    v_moneda := coalesce((p->>'moneda')::moneda, 'ARS');
  end if;

  -- Categoría (gasto, compartido, debo: de gasto; ingreso: fuente)
  if v_tipo in ('gasto', 'gasto_compartido', 'ingreso', 'debo') then
    select id, tipo into v_categoria, v_cat_tipo from categorias
      where id = (p->>'categoria_id')::uuid and user_id = p_user;
    if v_categoria is null then perform falla('Elegí una categoría.'); end if;
    if v_cat_tipo <> (case when v_tipo = 'ingreso' then 'ingreso' else 'gasto' end)::tipo_categoria then
      perform falla('Esa categoría no corresponde a este tipo.');
    end if;
  end if;

  if v_tipo in ('gasto', 'gasto_compartido') and p->>'gasto_fijo_id' is not null then
    select id into v_fijo from gastos_fijos where id = (p->>'gasto_fijo_id')::uuid and user_id = p_user;
    if v_fijo is null then perform falla('Ese gasto fijo no existe.'); end if;
  end if;

  if v_tipo = 'ingreso' then v_cliente := resolver_cliente(p_user, p->'cliente'); end if;

  if v_tipo = 'transferencia' then
    select id, moneda into v_destino, v_moneda_destino from cuentas
      where id = (p->>'cuenta_destino_id')::uuid and user_id = p_user;
    if v_destino is null then perform falla('Elegí a qué cuenta va.'); end if;
    if v_destino = v_cuenta then perform falla('Elegí dos cuentas distintas.'); end if;
    if v_moneda_destino <> v_moneda then
      v_monto_destino := (p->>'monto_destino')::numeric;
      if v_monto_destino is null or v_monto_destino <= 0 then
        perform falla('Si cambia la moneda, poné cuánto llegó.');
      end if;
    end if;
  end if;

  if v_tipo = 'gasto_compartido' then
    v_mi_parte := coalesce((p->>'mi_parte')::numeric, 0);
    if v_mi_parte < 0 or v_mi_parte > v_monto then perform falla('Tu parte no puede ser mayor que el total.'); end if;
    if jsonb_array_length(v_personas) = 0 then perform falla('Elegí con quién lo compartiste.'); end if;
  elsif v_tipo in ('preste', 'me_devolvieron', 'debo', 'le_pague') then
    if jsonb_array_length(v_personas) <> 1 then perform falla('Elegí una persona.'); end if;
  else
    v_personas := '[]'::jsonb;
  end if;

  insert into movimientos (user_id, fecha, tipo, monto, moneda, cuenta_id, categoria_id, mi_parte,
                           cuenta_destino_id, monto_destino, cliente_id, gasto_fijo_id, detalle)
  values (p_user, v_fecha, v_tipo, v_monto, v_moneda, v_cuenta, v_categoria, v_mi_parte,
          v_destino, v_monto_destino, v_cliente, v_fijo, nullif(trim(p->>'detalle'), ''))
  returning id into v_mov;

  for item in select * from jsonb_array_elements(v_personas) loop
    v_persona := resolver_persona(p_user, item);
    if v_persona = any(v_ids) then perform falla('Repetiste una persona.'); end if;
    v_ids := v_ids || v_persona;
    v_parte := coalesce((item->>'monto')::numeric, case when v_tipo <> 'gasto_compartido' then v_monto end);
    if v_parte is null or v_parte <= 0 then perform falla('Cada persona tiene que tener un monto mayor a cero.'); end if;
    if v_tipo <> 'gasto_compartido' and v_parte <> v_monto then
      perform falla('El monto de la persona tiene que ser el del movimiento.');
    end if;
    v_suma := v_suma + v_parte;
    insert into movimiento_personas (movimiento_id, persona_id, user_id, monto) values (v_mov, v_persona, p_user, v_parte);
  end loop;

  if v_tipo = 'gasto_compartido' and v_suma + v_mi_parte <> v_monto then
    perform falla(format('Las partes suman %s y el total es %s.',
                         fmt_monto(v_suma + v_mi_parte, v_moneda), fmt_monto(v_monto, v_moneda)));
  end if;

  return v_mov;
end $$;

-- Arqueo: conté la plata; si no coincide con la app, crea el ajuste. Devuelve la diferencia (0 = coincide).
create or replace function arqueo(p_user uuid, p_cuenta uuid, p_contado numeric, p_fecha date default current_date)
returns numeric language plpgsql as $$
declare v_saldo numeric(14,2); v_moneda moneda; v_dif numeric(14,2);
begin
  if p_contado is null or p_contado < 0 then perform falla('Lo contado no puede ser negativo.'); end if;
  select saldo, moneda into v_saldo, v_moneda from v_saldos where cuenta_id = p_cuenta and user_id = p_user;
  if v_moneda is null then perform falla('Elegí una cuenta.'); end if;
  v_dif := p_contado - v_saldo;
  if v_dif <> 0 then
    insert into movimientos (user_id, fecha, tipo, monto, moneda, cuenta_id, detalle)
    values (p_user, coalesce(p_fecha, current_date), 'ajuste', v_dif, v_moneda, p_cuenta,
            format('Arqueo: contaste %s, la app decía %s', fmt_monto(p_contado, v_moneda), fmt_monto(v_saldo, v_moneda)));
  end if;
  return v_dif;
end $$;

-- Deshacer: borra un movimiento del usuario. Si era el ingreso de un cobro, el cobro vuelve a pendiente.
create or replace function borrar_movimiento(p_user uuid, p_id uuid) returns void language plpgsql as $$
begin
  if not exists (select 1 from movimientos where id = p_id and user_id = p_user) then
    perform falla('Ese movimiento ya no existe.');
  end if;
  update cobros set estado = 'pendiente' where movimiento_id = p_id and user_id = p_user;
  delete from movimientos where id = p_id and user_id = p_user;
end $$;
