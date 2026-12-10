-- KELO PvP: modalidad de la partida (battle = Duelo Relámpago, race = Carrera Time Rush).
-- Aditiva y segura: si la tabla aún no existe, la crea la migración 20261209210000.
alter table public.kelo_pvp_matches add column if not exists mode text not null default 'battle';
comment on column public.kelo_pvp_matches.mode is 'Modalidad PvP: battle (Duelo Relámpago 60s) o race (Carrera Time Rush 45s).';
