"use client";

import Image from "next/image";

/**
 * Renders a sample result image.
 *
 * Displays the `/sample.png` asset using next/image with responsive sizing.
 * The image scales based on screen size: full width on mobile/tablet, 50% width on larger tablets, and up to 1000px on desktop.
 *
 * @returns A JSX element that renders the sample image.
 */
function SampleResult() {
  return (
    <Image
      src="/sample.png"
      alt="Sample Result"
      width={1000}
      height={1000}
      priority={true}
      loading="eager"
      className="w-full h-auto max-w-full"
      sizes="(max-width: 1024px) 100vw, (max-width: 1280px) 50vw, 1000px"
    />
  );
}

export default SampleResult;
