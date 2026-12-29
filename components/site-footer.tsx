const socials: Array<[string, React.ReactNode]> = [
  [
    'facebook',
    <svg key="fb" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M14 8V6c0-.9.2-1.500 1.600-1.500H17V1h-2.800C11 1 10 3 10 5.500V8H7.500v3.500H10V23h4V11.500h2.800L17.300 8z" />
    </svg>,
  ],
  [
    'twitter',
    <svg key="tw" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M23 4.600a9.300 9.300 0 0 1-2.700.7 4.700 4.700 0 0 0 2-2.600 9.400 9.400 0 0 1-3 1.100 4.700 4.700 0 0 0-8 4.300A13.300 13.300 0 0 1 1.700 3.200a4.700 4.700 0 0 0 1.500 6.300 4.700 4.700 0 0 1-2.100-.6c0 2.300 1.600 4.200 3.800 4.700a4.700 4.700 0 0 1-2.100.1 4.700 4.700 0 0 0 4.400 3.300A9.400 9.400 0 0 1 0 18.900 13.300 13.300 0 0 0 7.200 21c8.600 0 13.400-7.200 13.400-13.400v-.6A9.600 9.600 0 0 0 23 4.600z" />
    </svg>,
  ],
  [
    'google+',
    <svg key="gp" viewBox="0 0 24 24" width="20" height="20">
      <text
        x="12"
        y="16.500"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        fontFamily="Arial, sans-serif"
        fill="currentColor"
      >
        G+
      </text>
    </svg>,
  ],
  [
    'instagram',
    <svg
      key="ig"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.500" cy="6.500" r="1" fill="currentColor" stroke="none" />
    </svg>,
  ],
  [
    'pinterest',
    <svg key="pi" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M12 0a12 12 0 0 0-4.400 23.200c-.1-.9-.2-2.400 0-3.400l1.400-6s-.4-.7-.4-1.800c0-1.700 1-2.900 2.200-2.900 1 0 1.500.8 1.500 1.700 0 1-.7 2.600-1 4-.3 1.200.6 2.200 1.800 2.200 2.100 0 3.800-2.200 3.800-5.500 0-2.900-2.100-4.900-5-4.900-3.400 0-5.400 2.600-5.400 5.200 0 1 .4 2.100.9 2.700.1.100.1.200.1.300l-.3 1.400c0 .2-.2.300-.4.200-1.500-.7-2.400-2.900-2.400-4.600 0-3.800 2.700-7.300 7.900-7.300 4.200 0 7.400 3 7.400 6.900 0 4.100-2.600 7.500-6.200 7.500-1.200 0-2.400-.6-2.800-1.400l-.7 2.800c-.3 1-1 2.400-1.500 3.100A12 12 0 1 0 12 0z" />
    </svg>,
  ],
  [
    'skype',
    <svg key="sk" viewBox="0 0 24 24" width="20" height="20">
      <text
        x="12"
        y="17"
        textAnchor="middle"
        fontSize="15"
        fontWeight="700"
        fontFamily="Arial, sans-serif"
        fill="currentColor"
      >
        S
      </text>
    </svg>,
  ],
];

export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-social">
        {socials.map(([name, svg]) => (
          <a key={name} href="#" aria-label={name}>
            {svg}
          </a>
        ))}
      </div>
      <div className="footer-copyright">
        &copy; Copyright 2026, by <a href="#">OKSER Maroc</a>
      </div>
    </footer>
  );
}
