-- Fase 3 + arreglos de la revisión de la Fase 2:
-- editar movimientos, cobrar/descobrar con monto en otra moneda, alta de cobros,
-- arqueo siempre a hoy y con bloqueo, sin fechas futuras, nombres únicos sin mayúsculas.

-- Personas y clientes: "Beto" y "beto" son la misma (y dos altas a la vez no la duplican).
create unique index if not exists personas_nombre_unico on personas (user_id, lower(nombre));
create unique index if not exists clientes_nombre_unico on clientes (user_id, lower(nombre));

create or replace function resolver_persona(p_user uuid, j jsonb) returns uuid language plpgsql as $$
declare v_id uuid; v_nombre text := nullif(trim(j->>'nombre'), '');
begin
  if j ? 'id' and j->>'id' is not null then
    select id into v_id from personas where id = (j->>'id')::uuid and user_id = p_user;
    if v_id is null then perform falla('Esa persona no existe.'); end if;
    return v_id;
  end if;
  if v_nombre is null then perform falla('Falta la persona.'); end if;
  insert into personas (user_id, nombre) values (p_user, v_nombre)
    on conflict (user_id, lower(nombre)) do nothing returning id into v_id;
  if v_id is null then
    select id into v_id from personas where user_id = p_user and lower(nombre) = lower(v_nombre);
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
  insert into clientes (user_id, nombre) values (p_user, v_nombre)
    on conflict (user_id, lower(nombre)) do nothing returning id into v_id;
  if v_id is null then
    select id into v_id from clientes where user_id = p_user and lower(nombre) = lower(v_nombre);
  end if;
  return v_id;
end $$;

-- Núcleo compartido por registrar y editar: valida p y escribe el movimiento con sus personas.
-- p_id null = alta; si no, reemplaza ese movimiento (mismo id, así no se pierde el vínculo con un cobro).
create or replace function guardar_movimiento(p_user uuid, p jsonb, p_id uuid) returns uuid language plpgsql as $$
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
  if v_fecha > current_date then perform falla('No se pueden cargar movimientos con fecha futura.'); end if;

  if v_tipo <> 'debo' then
    select id, moneda into v_cuenta, v_moneda from cuentas
      where id = (p->>'cuenta_id')::uuid and user_id = p_user;
    if v_cuenta is null then perform falla('Elegí una cuenta.'); end if;
  else
    v_moneda := coalesce((p->>'moneda')::moneda, 'ARS');
  end if;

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

  if p_id is null then
    insert into movimientos (user_id, fecha, tipo, monto, moneda, cuenta_id, categoria_id, mi_parte,
                             cuenta_destino_id, monto_destino, cliente_id, gasto_fijo_id, detalle)
    values (p_user, v_fecha, v_tipo, v_monto, v_moneda, v_cuenta, v_categoria, v_mi_parte,
            v_destino, v_monto_destino, v_cliente, v_fijo, nullif(trim(p->>'detalle'), ''))
    returning id into v_mov;
  else
    -- Un ingreso que vino de un cobro conserva su cliente (el cobro lo sigue apuntando).
    select coalesce(c.cliente_id, v_cliente) into v_cliente
      from (select 1) x left join cobros c on c.movimiento_id = p_id and c.user_id = p_user;
    update movimientos set fecha = v_fecha, tipo = v_tipo, monto = v_monto, moneda = v_moneda, cuenta_id = v_cuenta,
           categoria_id = v_categoria, mi_parte = v_mi_parte, cuenta_destino_id = v_destino,
           monto_destino = v_monto_destino, cliente_id = v_cliente, gasto_fijo_id = v_fijo,
           detalle = nullif(trim(p->>'detalle'), '')
      where id = p_id and user_id = p_user
      returning id into v_mov;
    delete from movimiento_personas where movimiento_id = p_id;
  end if;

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

create or replace function registrar_movimiento(p_user uuid, p jsonb) returns uuid language sql as $$
  select guardar_movimiento(p_user, p, null)
$$;

create or replace function editar_movimiento(p_user uuid, p_id uuid, p jsonb) returns uuid language plpgsql as $$
declare v_tipo tipo_movimiento;
begin
  select tipo into v_tipo from movimientos where id = p_id and user_id = p_user for update;
  if v_tipo is null then perform falla('Ese movimiento ya no existe.'); end if;
  if v_tipo = 'saldo_inicial' then perform falla('El saldo inicial no se edita; corregilo con un arqueo.'); end if;
  if v_tipo = 'ajuste' then perform falla('Un arqueo no se edita: borralo y hacé el arqueo de nuevo.'); end if;
  if exists (select 1 from cobros where movimiento_id = p_id and user_id = p_user) and p->>'tipo' <> 'ingreso' then
    perform falla('Este ingreso viene de un cobro: para cambiarlo de tipo, deshacé el cobro en Freelance.');
  end if;
  return guardar_movimiento(p_user, p, p_id);
end $$;

-- Arqueo: siempre a hoy (comparar con el saldo de hoy) y con la cuenta bloqueada,
-- así dos arqueos seguidos no crean dos ajustes.
drop function if exists arqueo(uuid, uuid, numeric, date);
create or replace function arqueo(p_user uuid, p_cuenta uuid, p_contado numeric) returns numeric language plpgsql as $$
declare v_saldo numeric(14,2); v_moneda moneda; v_dif numeric(14,2);
begin
  if p_contado is null or p_contado < 0 then perform falla('Lo contado no puede ser negativo.'); end if;
  perform 1 from cuentas where id = p_cuenta and user_id = p_user for update;
  if not found then perform falla('Elegí una cuenta.'); end if;
  select saldo, moneda into v_saldo, v_moneda from v_saldos where cuenta_id = p_cuenta and user_id = p_user;
  v_dif := p_contado - v_saldo;
  if v_dif <> 0 then
    insert into movimientos (user_id, fecha, tipo, monto, moneda, cuenta_id, detalle)
    values (p_user, current_date, 'ajuste', v_dif, v_moneda, p_cuenta,
            format('Arqueo: contaste %s, la app decía %s', fmt_monto(p_contado, v_moneda), fmt_monto(v_saldo, v_moneda)));
  end if;
  return v_dif;
end $$;

create or replace function borrar_movimiento(p_user uuid, p_id uuid) returns void language plpgsql as $$
declare v_tipo tipo_movimiento;
begin
  select tipo into v_tipo from movimientos where id = p_id and user_id = p_user;
  if v_tipo is null then perform falla('Ese movimiento ya no existe.'); end if;
  if v_tipo = 'saldo_inicial' then perform falla('El saldo inicial no se borra; corregilo con un arqueo.'); end if;
  update cobros set estado = 'pendiente' where movimiento_id = p_id and user_id = p_user;
  delete from movimientos where id = p_id and user_id = p_user;
end $$;

-- Cobros freelance
-- p: { cliente: {id|nombre}, trabajo, monto, moneda, fecha? }
create or replace function nuevo_cobro(p_user uuid, p jsonb) returns uuid language plpgsql as $$
declare v_cliente uuid; v_id uuid; v_monto numeric(14,2) := (p->>'monto')::numeric;
begin
  v_cliente := resolver_cliente(p_user, p->'cliente');
  if v_cliente is null then perform falla('Falta el cliente.'); end if;
  if nullif(trim(p->>'trabajo'), '') is null then perform falla('Contá qué trabajo fue.'); end if;
  if v_monto is null or v_monto <= 0 then perform falla('El monto tiene que ser mayor a cero.'); end if;
  insert into cobros (user_id, fecha, cliente_id, trabajo, monto, moneda)
  values (p_user, coalesce((p->>'fecha')::date, current_date), v_cliente, trim(p->>'trabajo'), v_monto,
          coalesce((p->>'moneda')::moneda, 'ARS'))
  returning id into v_id;
  return v_id;
end $$;

-- Marcar cobrado: crea el ingreso (fuente Freelance, con cliente) en la cuenta elegida.
-- Si la cuenta es de otra moneda que el cobro, p_monto es lo que entró en la moneda de la cuenta.
drop function if exists cobrar(uuid, uuid, date);
create or replace function cobrar(p_user uuid, p_cobro uuid, p_cuenta uuid, p_fecha date default current_date,
                                  p_monto numeric default null) returns uuid language plpgsql as $$
declare c cobros%rowtype; v_moneda moneda; v_cat uuid; v_monto numeric(14,2); v_mov uuid;
begin
  select * into c from cobros where id = p_cobro and user_id = p_user for update;
  if not found then perform falla('Ese cobro no existe.'); end if;
  if c.estado <> 'pendiente' then perform falla('Ese cobro ya está cobrado.'); end if;
  select moneda into v_moneda from cuentas where id = p_cuenta and user_id = p_user;
  if v_moneda is null then perform falla('Elegí una cuenta.'); end if;
  if coalesce(p_fecha, current_date) > current_date then perform falla('No se pueden cargar movimientos con fecha futura.'); end if;
  if v_moneda = c.moneda then
    v_monto := c.monto;
  else
    v_monto := p_monto;
    if v_monto is null or v_monto <= 0 then perform falla('La cuenta es de otra moneda: poné cuánto entró.'); end if;
  end if;
  select id into v_cat from categorias where user_id = p_user and tipo = 'ingreso' and nombre = 'Freelance' limit 1;
  if v_cat is null then perform falla('Falta la categoría de ingreso "Freelance".'); end if;
  insert into movimientos (user_id, fecha, tipo, monto, moneda, cuenta_id, categoria_id, cliente_id, detalle)
  values (p_user, coalesce(p_fecha, current_date), 'ingreso', v_monto, v_moneda, p_cuenta, v_cat, c.cliente_id,
          'Cobro: ' || c.trabajo)
  returning id into v_mov;
  update cobros set estado = 'cobrado', movimiento_id = v_mov where id = p_cobro;
  return v_mov;
end $$;

-- Deshacer un cobro: borra el ingreso y el cobro vuelve a pendiente.
create or replace function descobrar(p_user uuid, p_cobro uuid) returns void language plpgsql as $$
declare v_mov uuid;
begin
  select movimiento_id into v_mov from cobros where id = p_cobro and user_id = p_user and estado = 'cobrado' for update;
  if not found then perform falla('Ese cobro no está cobrado.'); end if;
  update cobros set estado = 'pendiente', movimiento_id = null where id = p_cobro;
  if v_mov is not null then delete from movimientos where id = v_mov and user_id = p_user; end if;
end $$;
