"use client";

import { Button } from "components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { Download, ExternalLink } from "lucide-react";
import { useState } from "react";

interface PDFViewerProps {
  journeyId: string;
  fileName?: string;
  children: React.ReactNode;
}

/**
 * Renders a clickable trigger that opens a modal dialog to fetch and display a journey PDF, with download and "open in new tab" actions.
 *
 * Fetches the PDF from /api/journeys/{journeyId}/pdf-url, shows loading and error states, displays the PDF in an iframe when available, and cleans up temporary blob URLs after use.
 *
 * @param journeyId - The ID of the journey whose PDF report will be fetched and displayed
 * @param fileName - Optional filename to use when downloading the PDF; if omitted a default name derived from `journeyId` is used
 * @param children - Clickable element(s) that act as the trigger to open the PDF viewer dialog
 * @returns A React element containing the trigger and the modal PDF viewer with action buttons
 */
export function PDFViewer({ journeyId, fileName, children }: PDFViewerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const handleOpen = async () => {
    setIsOpen(true);
    setIsLoading(true);
    setError(null);

    try {
      // Fetch PDF directly from the API
      const response = await fetch(`/api/journeys/${journeyId}/pdf-url`);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      // Check if response is a PDF (content-type: application/pdf)
      const contentType = response.headers.get("content-type");
      if (contentType === "application/pdf") {
        // Create a blob URL for the PDF
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setPdfUrl(url);
      } else {
        // Handle JSON error response
        const data = await response.json();
        throw new Error(data.error || "Failed to load PDF");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load PDF");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(`/api/journeys/${journeyId}/pdf-url`);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = fileName || `journey-${journeyId.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up the blob URL
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download PDF");
    }
  };

  const handleOpenInNewTab = async () => {
    try {
      const response = await fetch(`/api/journeys/${journeyId}/pdf-url`);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");

      // Clean up the blob URL after a delay
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open PDF");
    }
  };

  return (
    <>
      <div onClick={handleOpen} className="cursor-pointer">
        {children}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0 flex flex-col overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b">
            <DialogTitle>Journey Report</DialogTitle>
            <DialogDescription>PDF report for journey {journeyId}</DialogDescription>
            <div className="flex gap-2 mt-4">
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button variant="outline" size="sm" onClick={handleOpenInNewTab}>
                <ExternalLink className="h-4 w-4 mr-2" />
                Open in New Tab
              </Button>
            </div>
          </DialogHeader>

          <div className="w-full h-[70vh] border-0 outline-none">
            {isLoading && (
              <div className="flex items-center justify-center h-96">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-sm text-muted-foreground">Loading PDF...</p>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center justify-center h-96">
                <div className="text-center">
                  <p className="text-sm text-red-600 mb-4">{error}</p>
                  <Button variant="outline" onClick={() => setIsOpen(false)}>
                    Close
                  </Button>
                </div>
              </div>
            )}

            {pdfUrl && !error && (
              <iframe
                src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                className="w-full h-full border-0 outline-none"
                onLoad={() => setIsLoading(false)}
                onError={() => {
                  setIsLoading(false);
                  setError("Failed to load PDF. Please try downloading instead.");
                }}
                title={`Journey Report ${journeyId}`}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}