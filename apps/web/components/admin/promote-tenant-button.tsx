// "use client";
// import promoteTenant from "app/actions/admin/promoteTenant";
// import { isErr } from "models/error/utils";
// import { useState } from "react";
// import { toast } from "sonner";
// import { Button } from "../ui/button";

// function PromoteTenantButton({ tenantId, isProd }: { tenantId: string; isProd: boolean }) {
//   const [loading, setLoading] = useState(false);

//   const onPromote = async () => {
//     setLoading(true);
//     try {
//       const result = await promoteTenant({ tenantId });
//       if (isErr(result)) {
//         toast.error(result.error.message);
//       } else {
//         toast.success("Tenant promoted to production");
//       }
//     } finally {
//       setLoading(false);
//     }
//   };
//   if (isProd) return null;
//   return (
//     <Button variant="outline" className="w-full" onClick={onPromote} disabled={loading}>
//       {loading ? "Promoting..." : "Promote to Production"}
//     </Button>
//   );
// }

// export default PromoteTenantButton;
