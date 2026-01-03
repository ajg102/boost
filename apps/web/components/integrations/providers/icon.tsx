import { HubspotIcon } from "./hubspot-icon";
import { MondayIcon } from "./monday-icon";

interface ProviderIconProps {
  provider: string;
  svgProps?: React.SVGProps<SVGSVGElement>;
}

function ProviderIcon({ provider, svgProps }: ProviderIconProps) {
  switch (provider) {
    case "monday":
      return <MondayIcon {...svgProps} />;
    case "hubspot":
      return <HubspotIcon {...svgProps} />;
    default:
      return null;
  }
}

export default ProviderIcon;
