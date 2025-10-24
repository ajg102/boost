import { NextRequest } from "next/server";

/**
 * CloudFront viewer location and device type headers that can be forwarded to the origin.
 * These headers are only available when CloudFront is configured to forward them.
 */
export interface CloudFrontViewerData {
  // Location headers
  country?: string;
  countryName?: string;
  region?: string;
  regionName?: string;
  city?: string;
  latitude?: string;
  longitude?: string;
  postalCode?: string;
  timeZone?: string;

  // Device type headers
  isDesktop?: boolean;
  isMobile?: boolean;
  isTablet?: boolean;
  isSmartTV?: boolean;
}

/**
 * Extracts CloudFront viewer location and device type headers from a NextRequest.
 * Returns a clean object with the available header data.
 *
 * @param request - The NextRequest object containing headers
 * @returns CloudFrontViewerData object with extracted header values
 */
export function extractCloudFrontHeaders(request: NextRequest): CloudFrontViewerData {
  const headers = request.headers;

  return {
    // Location headers
    country: headers.get("cloudfront-viewer-country") || undefined,
    countryName: headers.get("cloudfront-viewer-country-name") || undefined,
    region: headers.get("cloudfront-viewer-country-region") || undefined,
    regionName: headers.get("cloudfront-viewer-country-region-name") || undefined,
    city: headers.get("cloudfront-viewer-city") || undefined,
    latitude: headers.get("cloudfront-viewer-latitude") || undefined,
    longitude: headers.get("cloudfront-viewer-longitude") || undefined,
    postalCode: headers.get("cloudfront-viewer-postal-code") || undefined,
    timeZone: headers.get("cloudfront-viewer-time-zone") || undefined,

    // Device type headers (convert string to boolean)
    isDesktop: headers.get("cloudfront-is-desktop-viewer") === "true" || undefined,
    isMobile: headers.get("cloudfront-is-mobile-viewer") === "true" || undefined,
    isTablet: headers.get("cloudfront-is-tablet-viewer") === "true" || undefined,
    isSmartTV: headers.get("cloudfront-is-smarttv-viewer") === "true" || undefined,
  };
}

/**
 * Filters out undefined values from CloudFront viewer data to keep the JSON clean.
 *
 * @param data - CloudFrontViewerData object
 * @returns Clean object with only defined values
 */
export function cleanCloudFrontData(data: CloudFrontViewerData): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};

  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  });

  return cleaned;
}
