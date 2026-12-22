-- Si se corta la red al guardar y el teléfono reintenta, no se duplica el movimiento.
-- La pantalla Cargar manda una clave por carga; la misma clave devuelve el movimiento ya creado.

alter table movimientos add column clave uuid;
create unique index movimientos_clave on movimientos (user_id, clave) where clave is not null;

create or replace function registrar_movimiento(p_user uuid, p jsonb, p_clave uuid) returns uuid language plpgsql as $$
declare v_mov uuid; v_existente uuid;
begin
  if p_clave is null then return guardar_movimiento(p_user, p, null); end if;
  select id into v_existente from movimientos where user_id = p_user and clave = p_clave;
  if found then return v_existente; end if;

  v_mov := guardar_movimiento(p_user, p, null);
  begin
    update movimientos set clave = p_clave where id = v_mov;
  exception when unique_violation then
    -- Dos envíos a la vez con la misma clave: gana el primero, este se descarta.
    delete from movimientos where id = v_mov;
    select id into v_existente from movimientos where user_id = p_user and clave = p_clave;
    return v_existente;
  end;
  return v_mov;
end $$;
