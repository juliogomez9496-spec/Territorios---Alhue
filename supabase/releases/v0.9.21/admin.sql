BEGIN;
CREATE SCHEMA IF NOT EXISTS alhue_privado;
REVOKE ALL ON SCHEMA alhue_privado FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA alhue_privado TO service_role;
CREATE TABLE IF NOT EXISTS alhue_privado.alias_conductor (
 identificador text PRIMARY KEY REFERENCES public.alhue_cuentas_v07(identificador) ON DELETE CASCADE,
 alias_privado text NOT NULL CHECK (char_length(alias_privado) BETWEEN 1 AND 40)
);
ALTER TABLE alhue_privado.alias_conductor ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON alhue_privado.alias_conductor FROM PUBLIC,anon,authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON alhue_privado.alias_conductor TO service_role;
CREATE OR REPLACE FUNCTION public.alhue_admin_v0921(p_actor uuid,p_action text,p_identifier text,p_hash text,p_hours integer,p_alias text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE listado jsonb; dato jsonb; clave text:=p_identifier; etiqueta text:=btrim(coalesce(p_alias,'')); siguiente text;
BEGIN
 -- Existing administrator check and transaction lock also serialize ID assignment.
 listado:=public.alhue_admin_v07(p_actor,'list','',NULL,NULL);
 IF p_action IN ('list','auto') THEN
  SELECT 'P'||lpad(n::text,3,'0') INTO siguiente FROM generate_series(1,999) n
  WHERE NOT EXISTS (SELECT FROM jsonb_array_elements(listado->'cuentas') x WHERE x->>'id'='P'||lpad(n::text,3,'0')) ORDER BY n LIMIT 1;
 END IF;
 IF p_action='list' THEN
  RETURN listado || jsonb_build_object('nextId',siguiente,'cuentas',coalesce((
   SELECT jsonb_agg(x || jsonb_build_object('alias',coalesce(a.alias_privado,'')) ORDER BY x->>'id')
   FROM jsonb_array_elements(listado->'cuentas') x LEFT JOIN alhue_privado.alias_conductor a ON a.identificador=x->>'id'
  ),'[]'::jsonb));
 END IF;
 IF p_action IN ('auto','alias') THEN
  IF char_length(etiqueta)>40 OR etiqueta ~ '[[:cntrl:]]' THEN RAISE EXCEPTION 'Alias no válido'; END IF;
  IF p_action='auto' THEN
   IF siguiente IS NULL THEN RAISE EXCEPTION 'Sin identificadores disponibles'; END IF;
   clave:=siguiente;
   dato:=public.alhue_admin_v07(p_actor,'invite',clave,p_hash,p_hours);
  ELSE
   IF NOT EXISTS(SELECT FROM jsonb_array_elements(listado->'cuentas') x WHERE x->>'id'=clave) THEN RAISE EXCEPTION 'Cuenta no encontrada'; END IF;
   dato:=jsonb_build_object('ok',true,'id',clave);
  END IF;
  IF etiqueta='' THEN DELETE FROM alhue_privado.alias_conductor WHERE identificador=clave;
  ELSE INSERT INTO alhue_privado.alias_conductor VALUES(clave,etiqueta) ON CONFLICT(identificador) DO UPDATE SET alias_privado=excluded.alias_privado; END IF;
  RETURN dato;
 END IF;
 RETURN public.alhue_admin_v07(p_actor,p_action,clave,p_hash,p_hours);
END $fn$;
REVOKE ALL ON FUNCTION public.alhue_admin_v0921(uuid,text,text,text,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.alhue_admin_v0921(uuid,text,text,text,integer,text) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;