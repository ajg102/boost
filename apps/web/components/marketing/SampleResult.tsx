"use client";

import Image from "next/image";

/**
 * Renders a sample result image.
 *
 * Displays the `/sample.png` asset using next/image at 1000×1000 with alt text "Sample Result".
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
    />
  );
}

export default SampleResult;
