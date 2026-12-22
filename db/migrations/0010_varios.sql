-- Cargar por voz: varios movimientos de una frase se guardan todos juntos o ninguno.
-- p: lista de movimientos (cada uno como en registrar_movimiento) con su "clave" de idempotencia.
create or replace function registrar_movimientos(p_user uuid, p jsonb) returns uuid[] language plpgsql as $$
declare item jsonb; v_ids uuid[] := '{}';
begin
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) = 0 then perform falla('No hay nada para guardar.'); end if;
  if jsonb_array_length(p) > 20 then perform falla('Son demasiados movimientos juntos.'); end if;
  for item in select * from jsonb_array_elements(p) loop
    v_ids := v_ids || registrar_movimiento(p_user, item - 'clave', (item->>'clave')::uuid);
  end loop;
  return v_ids;
end $$;
