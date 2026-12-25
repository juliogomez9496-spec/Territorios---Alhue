-- v0.9.31: separate relative thickness for completed sidewalks in incomplete blocks.
-- Preserve existing configurations, permission model and all progress/map data.
ALTER TABLE public.alhue_apariencia_v096
  ADD COLUMN grosor_lechuga integer NOT NULL DEFAULT 0
  CONSTRAINT alhue_apariencia_v096_grosor_lechuga_check CHECK (grosor_lechuga BETWEEN -50 AND 75);
GRANT SELECT (grosor_lechuga), UPDATE (grosor_lechuga) ON public.alhue_apariencia_v096 TO authenticated;
NOTIFY pgrst, 'reload schema';
