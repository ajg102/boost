"use client";

import { PDFViewer } from "components/admin/reports/pdf-viewer";
import { Button } from "components/ui/button";
import { Download, ExternalLink, Eye } from "lucide-react";

interface JourneyActionsProps {
  journeyId: string;
}

/**
 * Render action controls to view, open, and download a journey's PDF.
 *
 * Renders a PDF viewer trigger, a button that opens the PDF in a new tab, and a button that downloads the PDF.
 *
 * @param journeyId - The journey identifier used to request the PDF from the backend and to generate the downloaded filename
 * @returns A React element containing the three action controls for the specified journey
 */
export function JourneyActions({ journeyId }: JourneyActionsProps) {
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
      link.download = `journey-${journeyId.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up the blob URL
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to download PDF");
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
      alert(err instanceof Error ? err.message : "Failed to open PDF");
    }
  };

  return (
    <div className="flex gap-2">
      <PDFViewer journeyId={journeyId} fileName={`journey-${journeyId.slice(0, 8)}.pdf`}>
        <Button variant="outline" size="sm" title="View PDF">
          <Eye className="h-4 w-4" />
        </Button>
      </PDFViewer>
      <Button variant="outline" size="sm" onClick={handleOpenInNewTab} title="Open in new tab">
        <ExternalLink className="h-4 w-4" />
      </Button>
      <Button variant="outline" size="sm" onClick={handleDownload} title="Download PDF">
        <Download className="h-4 w-4" />
      </Button>
    </div>
  );
}