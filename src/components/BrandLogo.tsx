interface BrandLogoProps {
  size?: 'sm' | 'lg';
}

export function BrandLogo({ size = 'sm' }: BrandLogoProps) {
  const lightLogoSrc = '/assets/aistudio/eventhub_logo_light.png';
  const darkLogoSrc = '/assets/aistudio/11d7d6bb-141a-458d-aafa-ffa9125d393c_7cae9cde.png';
  const heightClass = size === 'lg' ? 'h-16 sm:h-20' : 'h-9';

  return (
    <span className="inline-flex items-center whitespace-nowrap shrink-0 select-none">
      {/* Light mode brand asset matching dark mode artwork with black text/outline */}
      <img
        src={lightLogoSrc}
        alt="EventHub PH"
        referrerPolicy="no-referrer"
        className={`${heightClass} w-auto block dark:hidden object-contain`}
      />

      {/* Dark mode brand asset provided by user */}
      <img
        src={darkLogoSrc}
        alt="EventHub PH"
        referrerPolicy="no-referrer"
        className={`${heightClass} w-auto hidden dark:block object-contain`}
      />
    </span>
  );
}
