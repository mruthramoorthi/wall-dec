/**
 * 10 Curated Font Families for the Inventory ERP.
 * Specifically includes Lexend for maximum readability and visual fluency in ERP interfaces.
 */
export const AVAILABLE_FONTS = [
  {
    id: 'Lexend',
    name: 'Lexend',
    cssFamily: "'Lexend', sans-serif",
    category: 'High Fluency (Specially Recommended)',
    description: 'Engineered specifically to reduce visual stress and boost reading speed across dense tabular data and invoices.',
    badge: '★ Recommended',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  },
  {
    id: 'Inter',
    name: 'Inter',
    cssFamily: "'Inter', sans-serif",
    category: 'Modern UI Standard',
    description: 'The premier choice for contemporary web applications, enterprise dashboards, and crisp UI text.',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  },
  {
    id: 'Roboto',
    name: 'Roboto',
    cssFamily: "'Roboto', sans-serif",
    category: 'Clean Neo-Grotesque',
    description: 'Google’s reliable signature typeface with open curves and balanced geometric rhythm.',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  },
  {
    id: 'Poppins',
    name: 'Poppins',
    cssFamily: "'Poppins', sans-serif",
    category: 'Geometric Sans-Serif',
    description: 'Modern geometric curves and distinct circular counters for a vibrant, polished look.',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  },
  {
    id: 'Plus Jakarta Sans',
    name: 'Plus Jakarta Sans',
    cssFamily: "'Plus Jakarta Sans', sans-serif",
    category: 'Enterprise SaaS',
    description: 'Fresh, sophisticated typography tailored for clean corporate software and executive summaries.',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  },
  {
    id: 'Outfit',
    name: 'Outfit',
    cssFamily: "'Outfit', sans-serif",
    category: 'Contemporary & Crisp',
    description: 'Ultra-clean modern aesthetics with balanced proportions and excellent visual weight.',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  },
  {
    id: 'Open Sans',
    name: 'Open Sans',
    cssFamily: "'Open Sans', sans-serif",
    category: 'Universal Legibility',
    description: 'Extremely readable neutral letterforms designed for high legibility across screens.',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  },
  {
    id: 'Montserrat',
    name: 'Montserrat',
    cssFamily: "'Montserrat', sans-serif",
    category: 'Distinct & Professional',
    description: 'Inspired by early 20th century urban typography with structured architecture.',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  },
  {
    id: 'Lato',
    name: 'Lato',
    cssFamily: "'Lato', sans-serif",
    category: 'Warm Corporate',
    description: 'Harmonious blend of warm curves and classical proportions that feel trustworthy.',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  },
  {
    id: 'Nunito',
    name: 'Nunito',
    cssFamily: "'Nunito', sans-serif",
    category: 'Soft & Friendly Rounded',
    description: 'Well-rounded terminals providing a friendly, approachable feel during long working hours.',
    sampleText: 'Inventory ERP 1234567890 Qty: 450 Net: ₹1,85,420.00'
  }
];

const STORAGE_KEY = 'app_font_family';
export const DEFAULT_FONT_ID = 'Lexend';

/**
 * Get the currently active font configuration object.
 */
export function getActiveFont(fallbackId = DEFAULT_FONT_ID) {
  let stored = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
  const idToFind = stored || fallbackId;
  return (
    AVAILABLE_FONTS.find((f) => f.id.toLowerCase() === String(idToFind).toLowerCase()) ||
    AVAILABLE_FONTS[0]
  );
}

/**
 * Immediately apply the font family globally across the whole document.
 * Sets the CSS custom property on <html>, updates <body>, and persists to localStorage.
 */
export function applyFontFamily(fontIdOrName) {
  if (!fontIdOrName) return AVAILABLE_FONTS[0];

  const fontObj =
    AVAILABLE_FONTS.find(
      (f) =>
        f.id.toLowerCase() === String(fontIdOrName).toLowerCase() ||
        f.name.toLowerCase() === String(fontIdOrName).toLowerCase()
    ) || AVAILABLE_FONTS[0];

  const cssValue = fontObj.cssFamily;

  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--app-font-family', cssValue);
    if (document.body) {
      document.body.style.fontFamily = cssValue;
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY, fontObj.id);
  } catch {
    // Ignore storage restrictions
  }

  return fontObj;
}
