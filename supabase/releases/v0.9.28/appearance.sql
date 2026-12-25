-- v0.9.28: amplify only the positive sidewalk thickness adjustment.
-- No row data, RLS policies, cartography, or marking/progress is changed.
ALTER TABLE public.alhue_apariencia_v096
  DROP CONSTRAINT alhue_apariencia_v096_grosor_check,
  ADD CONSTRAINT alhue_apariencia_v096_grosor_check CHECK (grosor >= -50 AND grosor <= 75);
