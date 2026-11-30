-- Dark pre-activation Care Journey hardening (M25): F2, F2c, F2d, F3 lock/state checks, and NF4 event completeness.
BEGIN;

CREATE OR REPLACE FUNCTION public.cjp_event_insert() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  s_row public.sessions%ROWTYPE;
BEGIN
  IF NEW.actor_user_id IS NOT NULL THEN
    PERFORM 1
    FROM public.users
    WHERE id = NEW.actor_user_id AND role = NEW.actor_role AND status = 'ACTIVE'
    FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid event attribution' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.kind = 'CONSENT_ACTIVATED' THEN
    SELECT * INTO s_row
    FROM public.sessions
    WHERE id = NEW.session_evidence_id AND user_id = NEW.actor_user_id
    FOR SHARE;
  END IF;
  IF NEW.actor_role = 'PATIENT' THEN
    IF NEW.patient_id IS NULL THEN
      RAISE EXCEPTION 'Invalid patient event attribution' USING ERRCODE = '23514';
    END IF;
    PERFORM 1
    FROM public.patient_profiles
    WHERE id = NEW.patient_id AND user_id = NEW.actor_user_id
    FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid patient event attribution' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.actor_role = 'CLINICIAN' THEN
    PERFORM 1
    FROM public.clinician_profiles
    WHERE id = NEW.clinician_id AND user_id = NEW.actor_user_id
    FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid clinician event attribution' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.booking_id IS NOT NULL THEN
    PERFORM 1
    FROM public.bookings
    WHERE id = NEW.booking_id AND patient_id = NEW.patient_id
      AND clinician_id = NEW.clinician_id AND organization_id = NEW.organization_id
    FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid event booking scope' USING ERRCODE = '23514';
    END IF;
  END IF;
  -- Sample authoritative DB clock strictly after actor/session/profile/booking locks complete.
  NEW.recorded_at := clock_timestamp()::timestamptz(3);
  IF NEW.kind = 'CONSENT_ACTIVATED' AND (
    s_row.id IS NULL
    OR s_row.created_at > NEW.recorded_at
    OR s_row.expires_at <= NEW.recorded_at
    OR (s_row.revoked_at IS NOT NULL AND s_row.revoked_at <= NEW.recorded_at)
  ) THEN
    RAISE EXCEPTION 'Invalid consent attribution' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cjp_admission_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.ended_at IS NOT NULL THEN
      RAISE EXCEPTION 'Invalid admission scope' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.users
      WHERE id = NEW.clinician_user_id AND role = 'CLINICIAN' AND status = 'ACTIVE'
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid admission scope' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.organizations
      WHERE id = NEW.organization_id AND kind = 'CLINIC' AND status = 'ACTIVE'
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid admission scope' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.organization_memberships
      WHERE id = NEW.membership_id AND user_id = NEW.clinician_user_id AND organization_id = NEW.organization_id
        AND user_role = 'CLINICIAN' AND organization_kind = 'CLINIC' AND status = 'ACTIVE' AND ended_at IS NULL
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid admission scope' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.clinician_directory
      WHERE id = NEW.provider_id AND clinician_id = NEW.clinician_id AND clinician_user_id = NEW.clinician_user_id
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid admission scope' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.directory_affiliations
      WHERE id = NEW.affiliation_id AND provider_id = NEW.provider_id AND membership_id = NEW.membership_id
        AND organization_id = NEW.organization_id AND clinician_user_id = NEW.clinician_user_id AND withdrawn_at IS NULL
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid admission scope' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF OLD.ended_at IS NOT NULL OR
      (to_jsonb(NEW) - ARRAY['ended_at','end_event_id','verified_at','valid_until','verification_event_id'])
      IS DISTINCT FROM
      (to_jsonb(OLD) - ARRAY['ended_at','end_event_id','verified_at','valid_until','verification_event_id'])
    THEN
      RAISE EXCEPTION 'Admission context is immutable' USING ERRCODE = '23514';
    END IF;
    -- Refresh revalidates active directory/org/membership/user scope using NOWAIT so inverted direct DML fails closed.
    IF (NEW.verified_at, NEW.valid_until, NEW.verification_event_id) IS DISTINCT FROM
       (OLD.verified_at, OLD.valid_until, OLD.verification_event_id)
    THEN
      IF NEW.ended_at IS NOT NULL OR NEW.verified_at <= OLD.verified_at
        OR NEW.verified_at >= OLD.valid_until OR clock_timestamp() >= OLD.valid_until
        OR NEW.verification_event_id = OLD.verification_event_id
      THEN
        RAISE EXCEPTION 'Invalid verification refresh evidence' USING ERRCODE = '23514';
      END IF;
      PERFORM 1 FROM public.users
        WHERE id = NEW.clinician_user_id AND role = 'CLINICIAN' AND status = 'ACTIVE'
        FOR SHARE NOWAIT;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid verification refresh scope' USING ERRCODE = '23514';
      END IF;
      PERFORM 1 FROM public.organizations
        WHERE id = NEW.organization_id AND kind = 'CLINIC' AND status = 'ACTIVE'
        FOR SHARE NOWAIT;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid verification refresh scope' USING ERRCODE = '23514';
      END IF;
      PERFORM 1 FROM public.organization_memberships
        WHERE id = NEW.membership_id AND user_id = NEW.clinician_user_id AND organization_id = NEW.organization_id
          AND user_role = 'CLINICIAN' AND organization_kind = 'CLINIC' AND status = 'ACTIVE' AND ended_at IS NULL
        FOR SHARE NOWAIT;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid verification refresh scope' USING ERRCODE = '23514';
      END IF;
      PERFORM 1 FROM public.clinician_directory
        WHERE id = NEW.provider_id AND clinician_id = NEW.clinician_id AND clinician_user_id = NEW.clinician_user_id
        FOR SHARE NOWAIT;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid verification refresh scope' USING ERRCODE = '23514';
      END IF;
      PERFORM 1 FROM public.directory_affiliations
        WHERE id = NEW.affiliation_id AND provider_id = NEW.provider_id AND membership_id = NEW.membership_id
          AND organization_id = NEW.organization_id AND clinician_user_id = NEW.clinician_user_id AND withdrawn_at IS NULL
        FOR SHARE NOWAIT;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid verification refresh scope' USING ERRCODE = '23514';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cjp_journey_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  active_users integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.ended_at IS NOT NULL OR NEW.first_care_completed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Invalid initial Journey history' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.users
      WHERE id IN (NEW.patient_user_id, NEW.clinician_user_id)
      ORDER BY id
      FOR SHARE;
    SELECT count(*) INTO active_users FROM public.users
      WHERE (id = NEW.patient_user_id AND role = 'PATIENT' AND status = 'ACTIVE')
         OR (id = NEW.clinician_user_id AND role = 'CLINICIAN' AND status = 'ACTIVE');
    IF active_users <> 2 THEN
      RAISE EXCEPTION 'Invalid Journey evidence snapshot' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.clinician_patient_assignments
      WHERE id = NEW.assignment_id AND clinician_id = NEW.clinician_id AND patient_id = NEW.patient_id
        AND status = 'ACTIVE' AND ended_at IS NULL
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid Journey evidence snapshot' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.organizations
      WHERE id = NEW.organization_id AND kind = 'CLINIC' AND status = 'ACTIVE'
        AND status_version = NEW.clinic_status_version
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid Journey evidence snapshot' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.organization_memberships
      WHERE id = NEW.membership_id AND user_id = NEW.clinician_user_id AND organization_id = NEW.organization_id
        AND user_role = 'CLINICIAN' AND organization_kind = 'CLINIC' AND status = 'ACTIVE' AND ended_at IS NULL
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid Journey evidence snapshot' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.directory_affiliations
      WHERE id = NEW.affiliation_id AND provider_id = NEW.provider_id AND membership_id = NEW.membership_id
        AND organization_id = NEW.organization_id AND clinician_user_id = NEW.clinician_user_id AND withdrawn_at IS NULL
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid Journey evidence snapshot' USING ERRCODE = '23514';
    END IF;
    PERFORM 1 FROM public.care_journey_clinic_admissions
      WHERE id = NEW.admission_id AND ended_at IS NULL
        AND participated_at <= NEW.started_at
        AND valid_until > NEW.started_at
        AND verification_epoch = NEW.verification_epoch
        AND participation_epoch = NEW.participation_epoch
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid Journey evidence snapshot' USING ERRCODE = '23514';
    END IF;
  ELSIF OLD.ended_at IS NOT NULL OR
    (to_jsonb(NEW) - ARRAY['ended_at','end_event_id','end_reason','effective_cutoff_at'])
    IS DISTINCT FROM
    (to_jsonb(OLD) - ARRAY['ended_at','end_event_id','end_reason','effective_cutoff_at'])
  THEN
    -- Continuation remains deferred until exact completion evidence is approved.
    RAISE EXCEPTION 'Journey scope and history are immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cjp_booking_event_binding() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.care_journey_bookings b
    JOIN public.care_journeys j ON j.id = b.journey_id
    WHERE b.journey_id = NEW.journey_id
      AND b.booking_id = NEW.booking_id
      AND (NEW.kind <> 'CONSENT_ACTIVATED' OR (b.binding_kind = 'ANCHOR' AND b.replaced_binding_id IS NULL))
      AND (NEW.kind <> 'BOOKING_ATTACHED' OR (b.binding_kind = 'VISIT' AND b.replaced_binding_id IS NULL))
      AND (NEW.kind <> 'ANCHOR_REPLACED' OR (b.binding_kind = 'ANCHOR' AND b.replaced_binding_id IS NOT NULL AND b.ended_at IS NULL))
      AND (NEW.kind NOT IN ('BOOKING_ATTACHED', 'ANCHOR_REPLACED', 'CARE_COMPLETED') OR j.ended_at IS NULL)
  ) THEN
    RAISE EXCEPTION 'Invalid booking event binding' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.cjp_binding_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  slot_end timestamptz(3);
  j_row public.care_journeys%ROWTYPE;
  old_binding public.care_journey_bookings%ROWTYPE;
  booking_row public.bookings%ROWTYPE;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.ended_at IS NOT NULL OR NEW.ended_at IS NULL OR
      (to_jsonb(NEW) - 'ended_at') IS DISTINCT FROM (to_jsonb(OLD) - 'ended_at')
    THEN
      RAISE EXCEPTION 'Booking binding history is immutable' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.ended_at IS NOT NULL THEN
    RAISE EXCEPTION 'Invalid booking binding' USING ERRCODE = '23514';
  END IF;
  SELECT end_at INTO slot_end FROM public.availability_slots
    WHERE id = NEW.slot_id AND clinician_id = NEW.clinician_id AND clinician_user_id = NEW.clinician_user_id
      AND organization_id = NEW.organization_id AND provider_id = NEW.provider_id
      AND membership_id = NEW.membership_id AND affiliation_id = NEW.affiliation_id
    FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid booking binding' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO j_row FROM public.care_journeys WHERE id = NEW.journey_id FOR SHARE;
  IF NEW.replaced_binding_id IS NOT NULL THEN
    SELECT * INTO old_binding FROM public.care_journey_bookings
      WHERE id = NEW.replaced_binding_id AND journey_id = NEW.journey_id
      FOR SHARE;
  END IF;
  SELECT * INTO booking_row FROM public.bookings WHERE id = NEW.booking_id FOR SHARE;
  -- Stamp server attachment timestamp strictly after slot, Journey, replaced-binding, and booking locks complete.
  NEW.attached_at := clock_timestamp()::timestamptz(3);
  IF j_row.id IS NULL OR j_row.ended_at IS NOT NULL
    OR NEW.attached_at < j_row.started_at
    OR NEW.attached_at >= j_row.hard_expires_at
    OR (NEW.binding_kind = 'ANCHOR' AND slot_end > j_row.original_pre_care_ceiling_at)
  THEN
    RAISE EXCEPTION 'Invalid booking binding' USING ERRCODE = '23514';
  END IF;
  IF booking_row.id IS NULL OR booking_row.state NOT IN ('BOOKED', 'IN_CONSULTATION', 'CONSULTED') THEN
    RAISE EXCEPTION 'Invalid booking binding state' USING ERRCODE = '23514';
  END IF;
  IF NEW.replaced_binding_id IS NOT NULL AND (
    old_binding.id IS NULL
    OR old_binding.ended_at IS NULL
    OR old_binding.ended_at > NEW.attached_at
    OR booking_row.predecessor_id IS DISTINCT FROM old_binding.booking_id
  ) THEN
    RAISE EXCEPTION 'Invalid booking binding' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.cjp_event_completeness() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF NEW.kind = 'ENROLLED' AND NOT EXISTS (
    SELECT 1
    FROM public.care_journey_pairs p
    WHERE p.enrollment_event_id = NEW.id
      AND p.patient_id = NEW.patient_id
      AND p.clinician_id = NEW.clinician_id
      AND p.enrolled_at = NEW.recorded_at
      AND p.policy_version = NEW.policy_version
  ) THEN
    RAISE EXCEPTION 'Enrollment event requires matching Care Journey pair' USING ERRCODE = '23514';
  END IF;
  IF NEW.kind = 'CLINIC_VERIFIED' AND NOT EXISTS (
    SELECT 1
    FROM public.care_journey_clinic_admissions a
    WHERE a.id = NEW.admission_id
      AND a.clinician_id = NEW.clinician_id
      AND a.organization_id = NEW.organization_id
      AND a.policy_version = NEW.policy_version
      AND a.purpose = NEW.purpose
      AND a.credential_reference = NEW.credential_reference
      AND a.verification_event_id = NEW.id
      AND a.verified_at = NEW.recorded_at
  ) THEN
    RAISE EXCEPTION 'Verification event requires matching clinic admission' USING ERRCODE = '23514';
  END IF;
  IF NEW.kind = 'STANDING_OPT_IN' AND NOT EXISTS (
    SELECT 1
    FROM public.care_journey_clinic_admissions a
    WHERE a.id = NEW.admission_id
      AND a.clinician_id = NEW.clinician_id
      AND a.organization_id = NEW.organization_id
      AND a.policy_version = NEW.policy_version
      AND a.purpose = NEW.purpose
      AND a.participation_event_id = NEW.id
      AND a.participated_at = NEW.recorded_at
  ) THEN
    RAISE EXCEPTION 'Standing opt-in event requires matching clinic admission' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.cjp_event_insert() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cjp_admission_guard() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cjp_journey_guard() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cjp_booking_event_binding() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cjp_binding_guard() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cjp_event_completeness() FROM PUBLIC;

-- Fail closed if a custom default ACL grants authority on the new M25 trigger function.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_proc AS p
    CROSS JOIN LATERAL pg_catalog.aclexplode(
      COALESCE(p.proacl, pg_catalog.acldefault('f', p.proowner))
    ) AS acl
    WHERE p.oid = 'public.cjp_event_completeness()'::pg_catalog.regprocedure
      AND acl.grantee <> p.proowner
  ) THEN
    RAISE EXCEPTION 'Unexpected pre-activation hardening function privileges'
      USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE CONSTRAINT TRIGGER cjp_event_completeness_guard
  AFTER INSERT ON public.care_journey_events
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  WHEN (NEW.kind IN ('ENROLLED', 'CLINIC_VERIFIED', 'STANDING_OPT_IN'))
  EXECUTE FUNCTION public.cjp_event_completeness();

COMMIT;
