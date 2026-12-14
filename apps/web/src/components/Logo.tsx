const WIDTH = 233;

/** The full horizontal logo. Print-ready files, including icon-only, are in public/brand. */
export function Logo({ tagline = false, white = false, className = 'h-10' }: { tagline?: boolean; white?: boolean; className?: string }) {
  const height = tagline ? 80 : 64;
  return <img src={`/brand/udvexa-logo${tagline ? '-tagline' : ''}${white ? '-white' : ''}.svg`} alt="Udvexa" width={WIDTH} height={height} className={`w-auto ${className}`} />;
}

export const LogoIcon = ({ className = 'size-10' }: { className?: string }) => <img src="/brand/udvexa-icon.svg" alt="" width={64} height={64} className={className} />;
