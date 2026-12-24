-- Zeus AeroDesign — Migration V5: Organograma 2027, ADIP/Manufatura & 16 Sprints Anuais 2027
-- Idempotente: seguro executar mais de uma vez no SQL Editor do Supabase.

-- 1. Novas áreas técnicas (ADIP e Manufatura) e padronização do nome PCP
insert into public.areas (id, name, slug, short_code) values
  ('adip', 'ADIP', 'adip', 'ADIP'),
  ('manufatura', 'Manufatura', 'manufatura', 'MANU')
on conflict (id) do nothing;

update public.areas
set name = 'Integração (PCP)'
where id = 'integracao';

-- 2. Aprovar conta real de Richeldson (Shell) como Capitão (ZEUS 2027)
update public.profiles
set
  role = 'capitao',
  account_status = 'approved',
  bio = coalesce(nullif(trim(bio), ''), 'Capitão · Diretor de Projeto (ZEUS 2027)')
where id = 'e0b5c04f-f676-49c4-9a16-b2a280e31a4b';

delete from public.profile_areas
where profile_id = 'e0b5c04f-f676-49c4-9a16-b2a280e31a4b';

insert into public.profile_areas (profile_id, area_id, is_director, area_role)
select 'e0b5c04f-f676-49c4-9a16-b2a280e31a4b', a.area_id, false, 'efetivado'
from (values
  ('gestao'),
  ('financeiro'),
  ('integracao'),
  ('desempenho'),
  ('manufatura')
) as a(area_id)
where exists (select 1 from public.profiles where id = 'e0b5c04f-f676-49c4-9a16-b2a280e31a4b');

-- Vincular perfil fantasma de Richeldson à conta real para evitar duplicação
insert into public.ghost_allocations (ghost_id, profile_id, allocated_by)
select
  'ghost-richeldson',
  'e0b5c04f-f676-49c4-9a16-b2a280e31a4b',
  '7f6df8ac-f45c-49e7-80e2-883807fd889c'
where exists (select 1 from public.profiles where id = 'e0b5c04f-f676-49c4-9a16-b2a280e31a4b')
  and exists (select 1 from public.profiles where id = '7f6df8ac-f45c-49e7-80e2-883807fd889c')
on conflict (ghost_id) do update
set profile_id = excluded.profile_id,
    allocated_by = excluded.allocated_by,
    allocated_at = now();

-- 3. Garantir áreas 2027 do Júlio (Marketing + Aerodinâmica)
insert into public.profile_areas (profile_id, area_id, is_director, area_role)
select '7f6df8ac-f45c-49e7-80e2-883807fd889c', a.area_id, false, 'efetivado'
from (values ('marketing'), ('aerodinamica')) as a(area_id)
where exists (select 1 from public.profiles where id = '7f6df8ac-f45c-49e7-80e2-883807fd889c')
on conflict (profile_id, area_id) do nothing;

-- 4. Inserir as 16 Sprints Anuais da Temporada 2027 (preservando 100% das sprints de 2026)
insert into public.sprints (season_year, name, start_date, end_date, is_active)
select 2027, v.name, v.start_date::date, v.end_date::date, v.is_active
from (values
  ('Sprint 01 (11/01 – 24/01/2027)', '2027-01-11', '2027-01-24', true),
  ('Sprint 02 (25/01 – 21/02/2027)', '2027-01-25', '2027-02-21', false),
  ('Sprint 03 (22/02 – 07/03/2027)', '2027-02-22', '2027-03-07', false),
  ('Sprint 04 (08/03 – 21/03/2027)', '2027-03-08', '2027-03-21', false),
  ('Sprint 05 (22/03 – 04/04/2027)', '2027-03-22', '2027-04-04', false),
  ('Sprint 06 (05/04 – 18/04/2027)', '2027-04-05', '2027-04-18', false),
  ('Sprint 07 (19/04 – 02/05/2027)', '2027-04-19', '2027-05-02', false),
  ('Sprint 08 (03/05 – 16/05/2027)', '2027-05-03', '2027-05-16', false),
  ('Sprint 09 (17/05 – 30/05/2027)', '2027-05-17', '2027-05-30', false),
  ('Sprint 10 (31/05 – 13/06/2027)', '2027-05-31', '2027-06-13', false),
  ('Sprint 11 (14/06 – 27/06/2027)', '2027-06-14', '2027-06-27', false),
  ('Sprint 12 (28/06 – 11/07/2027)', '2027-06-28', '2027-07-11', false),
  ('Sprint 13 (12/07 – 25/07/2027)', '2027-07-12', '2027-07-25', false),
  ('Sprint 14 (26/07 – 08/08/2027)', '2027-07-26', '2027-08-08', false),
  ('Sprint 15 (09/08 – 22/08/2027)', '2027-08-09', '2027-08-22', false),
  ('Sprint 16 (23/08 – 05/09/2027)', '2027-08-23', '2027-09-05', false)
) as v(name, start_date, end_date, is_active)
where not exists (
  select 1 from public.sprints s
  where s.season_year = 2027
    and s.start_date = v.start_date::date
);

-- 5. Garantir evento da Competição SAE 2027 no calendário
insert into public.calendar_events (season_year, title, event_date, category, description)
select
  2027,
  'Competição SAE AeroDesign Brasil — 2027',
  '2027-10-28'::date,
  'competition',
  'Data prevista da etapa nacional SAE Brasil AeroDesign 2027.'
where not exists (
  select 1 from public.calendar_events
  where season_year = 2027 and category = 'competition'
);
