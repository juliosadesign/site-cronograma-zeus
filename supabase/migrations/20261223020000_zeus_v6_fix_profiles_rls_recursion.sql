-- Zeus AeroDesign — Migration V6: Fix infinite recursion (42P17) on public.profiles RLS
-- Causa raiz: a policy self_update_profile consultava public.profiles diretamente no WITH CHECK,
-- causando erro 42P17 em QUALQUER UPDATE em public.profiles (inclusive ao aprovar contas pendentes).

-- 1. Helpers SECURITY DEFINER em private.* para ler role e account_status sem recursão de RLS
CREATE OR REPLACE FUNCTION private.current_user_role()
RETURNS public.zeus_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.role
  FROM public.profiles p
  WHERE p.id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.current_user_account_status()
RETURNS public.zeus_account_status
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.account_status
  FROM public.profiles p
  WHERE p.id = (SELECT auth.uid());
$$;

REVOKE ALL ON FUNCTION private.current_user_role() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.current_user_account_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION private.current_user_account_status() TO authenticated;

-- 2. Substituir policies de UPDATE em public.profiles por uma única policy sem recursão
DROP POLICY IF EXISTS leadership_manage_profiles ON public.profiles;
DROP POLICY IF EXISTS self_update_profile ON public.profiles;
DROP POLICY IF EXISTS profiles_update_unified ON public.profiles;

CREATE POLICY profiles_update_unified ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    private.is_top_leadership()
    OR id = (SELECT auth.uid())
  )
  WITH CHECK (
    private.is_top_leadership()
    OR (
      id = (SELECT auth.uid())
      AND role = private.current_user_role()
      AND account_status = private.current_user_account_status()
    )
  );

-- 3. Padronizar SELECT de public.profiles para usar private.is_approved_member()
DROP POLICY IF EXISTS read_own_or_approved_profiles ON public.profiles;
CREATE POLICY read_own_or_approved_profiles ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR private.is_approved_member()
  );

-- 4. Padronizar policies de public.profile_areas para usar private.*
DROP POLICY IF EXISTS approved_read_profile_areas ON public.profile_areas;
CREATE POLICY approved_read_profile_areas ON public.profile_areas
  FOR SELECT TO authenticated
  USING (
    private.is_approved_member()
    OR profile_id = (SELECT auth.uid())
  );

DROP POLICY IF EXISTS leadership_manage_profile_areas ON public.profile_areas;
DROP POLICY IF EXISTS profile_areas_insert ON public.profile_areas;
DROP POLICY IF EXISTS profile_areas_update ON public.profile_areas;
DROP POLICY IF EXISTS profile_areas_delete ON public.profile_areas;

CREATE POLICY profile_areas_insert ON public.profile_areas
  FOR INSERT TO authenticated
  WITH CHECK (private.is_top_leadership());

CREATE POLICY profile_areas_update ON public.profile_areas
  FOR UPDATE TO authenticated
  USING (private.is_top_leadership())
  WITH CHECK (private.is_top_leadership());

CREATE POLICY profile_areas_delete ON public.profile_areas
  FOR DELETE TO authenticated
  USING (private.is_top_leadership());
