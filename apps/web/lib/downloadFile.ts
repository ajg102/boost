/**
 * Initiates a browser download using the body of a fetch `Response`.
 *
 * Converts the response to a Blob and triggers a download/save dialog for the user. Cleans up the generated object URL and the temporary anchor element after starting the download.
 *
 * @param response - The fetch `Response` whose body will be downloaded
 * @param filename - Optional filename to use for the downloaded file; defaults to `"download"`
 */
export async function downloadFile(response: Response, filename?: string): Promise<void> {
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "download";
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}
