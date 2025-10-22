import type { Knex } from "knex";

interface MetadataSelectOptions {
  programAlias?: string;
  metadataAlias?: string;
  as?: string;
}

export function selectCurrentProgramMetadata(
  db: Knex,
  { programAlias = "program", metadataAlias = "current_metadata", as = "program_metadata" }: MetadataSelectOptions = {}
) {
  return db.raw(
    `(
      COALESCE(??.metadata_json, '{}'::jsonb) ||
      COALESCE(
        jsonb_strip_nulls(
          jsonb_build_object(
            'cost', ??.cost,
            'tags', ??.tags,
            'duration', ??.duration,
            'location', ??.location,
            'deadlines', ??.deadlines,
            'eligibility', ??.eligibility,
            'program_url', ??.program_url,
            'application_url', ??.application_url
          )
        ),
        '{}'::jsonb
      )
    ) as ??`,
    [
      programAlias,
      metadataAlias,
      metadataAlias,
      metadataAlias,
      metadataAlias,
      metadataAlias,
      metadataAlias,
      metadataAlias,
      metadataAlias,
      as,
    ]
  );
}
