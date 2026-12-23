-- Zeus AeroDesign V4 (Idempotent): RLS Hardening, Schema Alignment & Data Fix
-- Execute no SQL Editor do Supabase Dashboard (projeto zeus-aerodesign).

-- 1. Permitir tarefas "Sem responsável" / atribuídas a membro fantasma apenas na UI
ALTER TABLE public.sprint_tasks
  ALTER COLUMN assignee_id DROP NOT NULL;

-- 2. Garantir coluna season_year nas tabelas que já são filtradas/inseridas por temporada
ALTER TABLE public.report_sections
  ADD COLUMN IF NOT EXISTS season_year integer NOT NULL DEFAULT 2026;
ALTER TABLE public.meetings
  ADD COLUMN IF NOT EXISTS season_year integer NOT NULL DEFAULT 2026;
ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS season_year integer NOT NULL DEFAULT 2026;
ALTER TABLE public.calendar_events
  ADD COLUMN IF NOT EXISTS season_year integer NOT NULL DEFAULT 2026;

-- 3. Proteger campos de aprovação/validação em sprint_tasks contra escalação por responsáveis comuns
CREATE OR REPLACE FUNCTION private.enforce_sprint_task_update_permissions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
  v_is_top boolean;
  v_is_dir boolean;
BEGIN
  -- Permitir manutenção administrativa via SQL Editor / Table Editor / service_role
  IF v_jwt_role = 'service_role'
     OR ((SELECT auth.uid()) IS NULL AND v_pg_role IN ('', 'none', 'postgres', 'supabase_admin', 'service_role'))
  THEN
    RETURN NEW;
  END IF;

  v_is_top := private.is_top_leadership();
  v_is_dir := private.is_area_director(OLD.area_id);
  -- Mudança de área exige ser diretor na área antiga E na nova (ou liderança)
  IF NEW.area_id IS DISTINCT FROM OLD.area_id THEN
    IF NOT (v_is_top OR (v_is_dir AND private.is_area_director(NEW.area_id))) THEN
      RAISE EXCEPTION 'Apenas liderança ou diretores das áreas envolvidas podem mover a tarefa.';
    END IF;
  END IF;

  -- Campos administrativos da tarefa só podem ser editados por diretor da área ou liderança
  IF NOT v_is_dir THEN
    IF NEW.sprint_id IS DISTINCT FROM OLD.sprint_id
       OR NEW.assignee_id IS DISTINCT FROM OLD.assignee_id
       OR NEW.created_by IS DISTINCT FROM OLD.created_by
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.description IS DISTINCT FROM OLD.description
       OR NEW.priority IS DISTINCT FROM OLD.priority
       OR NEW.external_url IS DISTINCT FROM OLD.external_url
       OR NEW.impacted_area_ids IS DISTINCT FROM OLD.impacted_area_ids
       OR NEW.blocked_by_area_id IS DISTINCT FROM OLD.blocked_by_area_id
       OR NEW.blocked_reason IS DISTINCT FROM OLD.blocked_reason
    THEN
      RAISE EXCEPTION 'Apenas diretor da área ou liderança podem editar dados administrativos da tarefa.';
    END IF;

    -- Responsável comum não pode validar como diretor (apenas limpar ao sair de verde)
    IF (NEW.director_validated = true AND OLD.director_validated = false)
       OR NEW.director_validated_by IS DISTINCT FROM OLD.director_validated_by
    THEN
      RAISE EXCEPTION 'Apenas diretor da área ou liderança podem validar esta entrega.';
    END IF;
  END IF;

  -- Aprovação oficial em reunião exige liderança máxima (apenas limpar ao sair de verde)
  IF NOT v_is_top THEN
    IF (NEW.meeting_approved = true AND OLD.meeting_approved = false)
       OR (NEW.meeting_approved_by IS DISTINCT FROM OLD.meeting_approved_by AND NEW.meeting_approved_by IS NOT NULL)
       OR (NEW.approved_at IS DISTINCT FROM OLD.approved_at AND NEW.approved_at IS NOT NULL)
    THEN
      RAISE EXCEPTION 'Apenas Desenvolvedor, Capitão ou Co-Capitão podem aprovar em reunião.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_sprint_task_update_permissions ON public.sprint_tasks;
CREATE TRIGGER trg_enforce_sprint_task_update_permissions
  BEFORE UPDATE ON public.sprint_tasks
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_sprint_task_update_permissions();

-- Atualizar policies de sprint_tasks para usar schema private.*
DROP POLICY IF EXISTS director_insert_tasks ON public.sprint_tasks;
DROP POLICY IF EXISTS member_or_director_update_tasks ON public.sprint_tasks;
DROP POLICY IF EXISTS director_delete_tasks ON public.sprint_tasks;

CREATE POLICY sprint_tasks_insert ON public.sprint_tasks
  FOR INSERT TO authenticated
  WITH CHECK (private.is_area_director(area_id));

CREATE POLICY sprint_tasks_update ON public.sprint_tasks
  FOR UPDATE TO authenticated
  USING (assignee_id = (SELECT auth.uid()) OR private.is_area_director(area_id))
  WITH CHECK (assignee_id = (SELECT auth.uid()) OR private.is_area_director(area_id));

CREATE POLICY sprint_tasks_delete ON public.sprint_tasks
  FOR DELETE TO authenticated
  USING (private.is_area_director(area_id));

-- 4. Hardening de register_or_bootstrap_profile_v3:
--    Usa e-mail confiável de auth.users e impede auto-atribuição de area_role='diretor' para contas pending.
CREATE OR REPLACE FUNCTION public.register_or_bootstrap_profile_v3(
  p_full_name text,
  p_email text,
  p_requested_role public.zeus_role DEFAULT 'calouro'::public.zeus_role,
  p_area_memberships jsonb DEFAULT '[]'::jsonb
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_auth_email text;
  v_is_first boolean;
  v_profile public.profiles;
  v_item jsonb;
  v_area_id text;
  v_area_role text;
  v_effective_area_role text;
  v_inserted integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF FOUND THEN
    RETURN v_profile;
  END IF;

  SELECT u.email INTO v_auth_email FROM auth.users u WHERE u.id = v_uid;
  v_auth_email := COALESCE(NULLIF(trim(v_auth_email), ''), NULLIF(trim(p_email), ''));

  LOCK TABLE public.profiles IN SHARE ROW EXCLUSIVE MODE;
  SELECT NOT EXISTS (SELECT 1 FROM public.profiles) INTO v_is_first;

  INSERT INTO public.profiles (id, full_name, email, role, account_status, requested_role)
  VALUES (
    v_uid,
    COALESCE(NULLIF(trim(p_full_name), ''), v_auth_email),
    v_auth_email,
    CASE WHEN v_is_first THEN 'desenvolvedor'::public.zeus_role ELSE 'calouro'::public.zeus_role END,
    CASE WHEN v_is_first THEN 'approved'::public.zeus_account_status ELSE 'pending'::public.zeus_account_status END,
    p_requested_role
  )
  RETURNING * INTO v_profile;

  IF p_area_memberships IS NOT NULL AND jsonb_typeof(p_area_memberships) = 'array' THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_area_memberships) LOOP
      v_area_id := COALESCE(v_item->>'area_id', v_item->>'areaId', '');
      v_area_role := COALESCE(v_item->>'area_role', v_item->>'role', 'calouro');
      IF v_area_role NOT IN ('diretor', 'efetivado', 'calouro') THEN
        v_area_role := 'calouro';
      END IF;
      -- Contas não-bootstrap entram sempre como 'calouro' até aprovação pela liderança
      v_effective_area_role := CASE WHEN v_is_first THEN v_area_role ELSE 'calouro' END;

      IF EXISTS (SELECT 1 FROM public.areas WHERE id = v_area_id) THEN
        INSERT INTO public.profile_areas (profile_id, area_id, is_director, area_role)
        VALUES (v_uid, v_area_id, (v_is_first AND v_effective_area_role = 'diretor'), v_effective_area_role)
        ON CONFLICT (profile_id, area_id) DO UPDATE
          SET area_role = EXCLUDED.area_role,
              is_director = EXCLUDED.is_director;
        v_inserted := v_inserted + 1;
      END IF;
    END LOOP;
  END IF;

  IF v_inserted = 0 THEN
    INSERT INTO public.profile_areas (profile_id, area_id, is_director, area_role)
    VALUES (v_uid, 'aerodinamica', false, 'calouro')
    ON CONFLICT (profile_id, area_id) DO NOTHING;
  END IF;

  RETURN v_profile;
END;
$$;

REVOKE ALL ON FUNCTION public.register_or_bootstrap_profile_v3(text, text, public.zeus_role, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_or_bootstrap_profile_v3(text, text, public.zeus_role, jsonb) TO authenticated;

-- 5. Hardening de area_feature_requests (policies private.* + trigger para status/dev_notes)
CREATE OR REPLACE FUNCTION private.enforce_feature_request_triage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
  v_pg_role text := coalesce(current_setting('role', true), '');
BEGIN
  -- Permitir manutenção administrativa via SQL Editor / Table Editor / service_role
  IF v_jwt_role = 'service_role'
     OR ((SELECT auth.uid()) IS NULL AND v_pg_role IN ('', 'none', 'postgres', 'supabase_admin', 'service_role'))
  THEN
    RETURN NEW;
  END IF;

  IF NOT private.is_top_leadership() THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       OR NEW.dev_notes IS DISTINCT FROM OLD.dev_notes
    THEN
      RAISE EXCEPTION 'Apenas Desenvolvedor, Capitão ou Co-Capitão podem alterar status ou notas técnicas.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_feature_request_triage ON public.area_feature_requests;
CREATE TRIGGER trg_enforce_feature_request_triage
  BEFORE UPDATE ON public.area_feature_requests
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_feature_request_triage();

DROP POLICY IF EXISTS "Directors and top leadership can view area feature requests" ON public.area_feature_requests;
DROP POLICY IF EXISTS "Directors and top leadership can insert area feature requests" ON public.area_feature_requests;
DROP POLICY IF EXISTS "Directors and top leadership can update area feature requests" ON public.area_feature_requests;
DROP POLICY IF EXISTS "Authors or top leadership can delete area feature requests" ON public.area_feature_requests;

CREATE POLICY area_feature_requests_select ON public.area_feature_requests
  FOR SELECT TO authenticated
  USING (private.is_area_director(area_id) OR private.is_top_leadership());

CREATE POLICY area_feature_requests_insert ON public.area_feature_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    author_id = (SELECT auth.uid())
    AND (private.is_area_director(area_id) OR private.is_top_leadership())
  );

CREATE POLICY area_feature_requests_update ON public.area_feature_requests
  FOR UPDATE TO authenticated
  USING (private.is_area_director(area_id) OR private.is_top_leadership())
  WITH CHECK (private.is_area_director(area_id) OR private.is_top_leadership());

CREATE POLICY area_feature_requests_delete ON public.area_feature_requests
  FOR DELETE TO authenticated
  USING (author_id = (SELECT auth.uid()) OR private.is_top_leadership());

-- 6. Hardening de ghost_allocations (policies private.*)
DROP POLICY IF EXISTS "Approved members can view ghost allocations" ON public.ghost_allocations;
DROP POLICY IF EXISTS "Top leadership can insert ghost allocations" ON public.ghost_allocations;
DROP POLICY IF EXISTS "Top leadership can update ghost allocations" ON public.ghost_allocations;
DROP POLICY IF EXISTS "Top leadership can delete ghost allocations" ON public.ghost_allocations;

CREATE POLICY ghost_allocations_select ON public.ghost_allocations
  FOR SELECT TO authenticated
  USING (private.is_approved_member());

CREATE POLICY ghost_allocations_insert ON public.ghost_allocations
  FOR INSERT TO authenticated
  WITH CHECK (private.is_top_leadership());

CREATE POLICY ghost_allocations_update ON public.ghost_allocations
  FOR UPDATE TO authenticated
  USING (private.is_top_leadership())
  WITH CHECK (private.is_top_leadership());

CREATE POLICY ghost_allocations_delete ON public.ghost_allocations
  FOR DELETE TO authenticated
  USING (private.is_top_leadership());

-- 7. Hardening de area_notes (alinhar com a UI: UPDATE autor/diretor, DELETE apenas diretor)
DROP POLICY IF EXISTS private_area_notes_all ON public.area_notes;

CREATE POLICY area_notes_select ON public.area_notes
  FOR SELECT TO authenticated
  USING (private.is_in_area(area_id));

CREATE POLICY area_notes_insert ON public.area_notes
  FOR INSERT TO authenticated
  WITH CHECK (private.is_in_area(area_id) AND author_id = (SELECT auth.uid()));

CREATE POLICY area_notes_update ON public.area_notes
  FOR UPDATE TO authenticated
  USING (private.is_area_director(area_id) OR (private.is_in_area(area_id) AND author_id = (SELECT auth.uid())))
  WITH CHECK (private.is_area_director(area_id) OR (private.is_in_area(area_id) AND author_id = (SELECT auth.uid())));

CREATE POLICY area_notes_delete ON public.area_notes
  FOR DELETE TO authenticated
  USING (private.is_area_director(area_id));

-- 8. Correção do typo em tarefa importada do Teams ("arasto pasasita" -> "arrasto parasita")
UPDATE public.sprint_tasks
SET
  title = regexp_replace(title, 'arasto\s+pasasita', 'arrasto parasita', 'gi'),
  description = regexp_replace(description, 'arasto\s+pasasita', 'arrasto parasita', 'gi')
WHERE title ~* 'arasto\s+pasasita'
   OR description ~* 'arasto\s+pasasita';
