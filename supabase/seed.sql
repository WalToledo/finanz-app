-- =====================================================================
-- 💰 Datos iniciales (tus cuentas, categorías, personas, saldos y meta)
-- 1) Entrá una vez a la app con Google para que exista tu usuario.
-- 2) Copiá tu User UID de Supabase → Authentication → Users.
-- 3) Corré este archivo y después:  select sembrar('TU-USER-UID');
-- =====================================================================

create or replace function sembrar(p_user uuid) returns void language plpgsql as $$
declare
  c_mp uuid; c_ars uuid; c_usd uuid; cat_susc uuid; f_icloud uuid;
begin
  insert into cuentas (user_id, nombre, moneda, icono, orden) values
    (p_user, 'Mercado Pago', 'ARS', '💳', 1) returning id into c_mp;
  insert into cuentas (user_id, nombre, moneda, icono, orden) values
    (p_user, 'Efectivo ARS', 'ARS', '💵', 2) returning id into c_ars;
  insert into cuentas (user_id, nombre, moneda, icono, orden) values
    (p_user, 'Efectivo USD', 'USD', '💲', 3) returning id into c_usd;

  insert into categorias (user_id, nombre, tipo, icono, color, orden) values
    (p_user, 'Comida / Súper', 'gasto', '🛒', '#16A34A', 1),
    (p_user, 'Suscripciones',  'gasto', '🔁', '#7C3AED', 2),
    (p_user, 'Servicios',      'gasto', '💡', '#0369A1', 3),
    (p_user, 'Transporte',     'gasto', '🚌', '#CA8A04', 4),
    (p_user, 'Facultad',       'gasto', '🎓', '#2563EB', 5),
    (p_user, 'Salidas',        'gasto', '🎉', '#DB2777', 6),
    (p_user, 'Cena',           'gasto', '🍽️', '#EA580C', 7),
    (p_user, 'Salud',          'gasto', '🩺', '#DC2626', 8),
    (p_user, 'Tecnología',     'gasto', '💻', '#0F766E', 9),
    (p_user, 'Otros',          'gasto', '📦', '#6B7280', 10),
    (p_user, 'Sueldo',         'ingreso', '💼', '#15803D', 1),
    (p_user, 'Freelance',      'ingreso', '🧑‍💻', '#0F766E', 2),
    (p_user, 'Viejos',         'ingreso', '👨‍👩‍👦', '#CA8A04', 3),
    (p_user, 'Otros ingresos', 'ingreso', '✨', '#6B7280', 4);

  insert into personas (user_id, nombre) values
    (p_user, 'Nico'), (p_user, 'Beto'), (p_user, 'Caro'), (p_user, 'Diego'), (p_user, 'Eli');

  select id into cat_susc from categorias where user_id = p_user and nombre = 'Suscripciones';
  insert into gastos_fijos (user_id, nombre, monto_aprox, dia_pago, cuenta_id, categoria_id)
    values (p_user, 'iCloud 50 GB', 2181.59, 5, c_mp, cat_susc) returning id into f_icloud;

  insert into movimientos (user_id, fecha, tipo, monto, moneda, cuenta_id, detalle) values
    (p_user, '2026-12-21', 'saldo_inicial', 52000, 'ARS', c_mp,  'Saldo al empezar'),
    (p_user, '2026-12-21', 'saldo_inicial', 35000, 'ARS', c_ars, 'Saldo al empezar'),
    (p_user, '2026-12-21', 'saldo_inicial', 1000,  'USD', c_usd, 'Saldo al empezar');

  insert into metas (user_id, nombre, objetivo, moneda, fecha_limite, ahorro_planeado)
    values (p_user, 'Ahorro 2027', 20000, 'USD', '2027-12-31', 2000);
end $$;
