export default async function ErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error: string }>;
}) {
  const { error } = await searchParams;
  if (error) {
    throw new Error(error);
  }
  return null;
}
