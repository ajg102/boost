import { knex } from "@boost/db";
import { Badge } from "components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "components/ui/card";
import Link from "next/link";

interface FormRow {
  slug: string;
  version_count: number;
  published_version: number | null;
  display_title: string;
  display_state: string | null;
}

const AdminFormsPage = async ({ params }: { params: Promise<{ tenantId: string }> }) => {
  const { tenantId } = await params;
  const db = knex();
  const { rows } = await db.raw<{ rows: FormRow[] }>(
    `
    SELECT 
      f.slug,
      COUNT(f.id) AS version_count,
      MAX(CASE WHEN f.state = 'published' THEN f.version ELSE NULL END) AS published_version,
      COALESCE(
        MAX(CASE WHEN f.state = 'published' THEN f.title ELSE NULL END),
        MAX(CASE WHEN f.state = 'draft' THEN f.title ELSE NULL END)
      ) AS display_title,
      COALESCE(
        MAX(CASE WHEN f.state = 'published' THEN 'published' ELSE NULL END),
        MAX(CASE WHEN f.state = 'draft' THEN 'draft' ELSE NULL END)
      ) AS display_state
    FROM form f
    WHERE f.tenant_id = ?
    GROUP BY f.slug
    ORDER BY f.slug
  `,
    [tenantId]
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Forms</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">No forms found</p>
            <p className="text-xs mt-1">Create a new form to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {rows.map((row) => (
              <Link
                key={row.slug}
                href={`/admin/${tenantId}/forms/${row.slug}`}
                className="block"
                aria-label={`View details for ${row.display_title} form`}
              >
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle className="text-lg">{row.display_title}</CardTitle>
                    <div className="mt-1">
                      <Badge
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          row.display_state === "published"
                            ? "bg-green-100 text-green-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {row.display_state === "published" ? "Published" : "Draft"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{row.version_count} versions</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminFormsPage;
