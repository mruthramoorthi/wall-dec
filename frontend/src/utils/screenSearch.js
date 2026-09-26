/**
 * Maximum Possibility Search Engine for ERP Screens
 * Provides smart fuzzy matching, abbreviation/subsequence detection,
 * typo tolerance, and keyword/alias search.
 */

// Aliases and synonyms mapped to screen keys for natural search discovery
export const SCREEN_ALIASES = {
  dashboard: ['home', 'overview', 'summary', 'stats', 'analytics', 'kpi', 'main', 'start'],
  company: ['company', 'registration', 'business', 'org', 'firm', 'gst', 'tin', 'address', 'tax', 'details', 'setup'],
  employee: ['employee', 'employees', 'staff', 'users', 'worker', 'team', 'personnel', 'login', 'account', 'hr'],
  role_master: ['role', 'roles', 'permission', 'position', 'designation', 'authority', 'security', 'access'],
  screen_rights: ['screen', 'rights', 'permissions', 'access control', 'privilege', 'security', 'authorization', 'roles'],
  bank_master: ['bank', 'banking', 'accounts', 'branch', 'ifsc', 'cheque', 'deposit', 'bank account'],
  transaction_master: ['transaction', 'contra', 'transfer', 'journal', 'bank transfer', 'entry'],
  expense_category: ['expense category', 'categories', 'cost head', 'expense type', 'heads'],
  size_master: ['size', 'sizes', 'dimension', 'measurement', 'width', 'height', 'wallpaper size', 'dimensions', 'roll size'],
  dealer_master: ['dealer', 'dealers', 'supplier', 'suppliers', 'vendor', 'vendors', 'wholesaler', 'party', 'source'],
  customer_master: ['customer', 'customers', 'client', 'clients', 'buyer', 'buyers', 'party', 'contact', 'phone'],
  stock_inward: ['stock inward', 'inward', 'purchase', 'receiving', 'goods receive', 'inventory in', 'bill inward', 'rolls inward', 'entry'],
  rate_master: ['rate', 'rates', 'pricing', 'price', 'selling price', 'cost', 'discount', 'margin', 'mrp'],
  stock_check: ['stock check', 'stock checking', 'inventory', 'check stock', 'available rolls', 'balance', 'inquiry', 'search rolls', 'designs', 'lookup', 'find'],
  billing: ['billing', 'bill', 'pos', 'sales invoice', 'invoice', 'checkout', 'sale', 'counter', 'tax bill', 'print invoice', 'payment', 'cash'],
  credit_received: ['credit received', 'credit collection', 'payment received', 'collection', 'udhar recovery', 'party payment', 'receipt'],
  credit_report: ['credit report', 'credit balance', 'outstanding', 'dues', 'receivables', 'customer ledger', 'udhar', 'pending'],
  advance: ['advance', 'prebooking', 'pre-booking', 'advance booking', 'deposit', 'advance payment', 'token'],
  expense: ['expense', 'expenses', 'daily expense', 'spending', 'voucher', 'petty cash', 'cost', 'payout'],
  amount_transaction: ['amount transaction', 'ledger', 'journal entry', 'double entry', 'accounting', 'contra', 'voucher'],
  profile: ['my profile', 'profile', 'user account', 'password', 'change password', 'settings', 'avatar', 'user'],
  orders_admin: ['orders', 'admin orders', 'order management', 'e-commerce', 'customer orders', 'dispatch', 'tracking', 'sales orders'],
  accounts_reports: ['accounts reports', 'accounting reports', 'profit and loss', 'pnl', 'balance sheet', 'trial balance', 'financial statements', 'general ledger'],
  dealer_payment: ['dealer payment', 'vendor payment', 'supplier payout', 'pay dealer', 'settlement', 'dealer dues'],
  control_panel: ['control panel', 'settings', 'configuration', 'theme', 'font', 'bill prefix', 'launcher', 'preferences', 'system'],
  global_screens: ['global screens', 'active screens', 'feature flags', 'system screens', 'toggle screens'],
  product_name_master: ['product name', 'product master', 'products', 'product category', 'item master', 'categories', 'lines', 'hsn', 'wall panel', 'wallpaper', 'louvers', 'product line'],
  design_name_master: ['design name', 'design master', 'designs', 'patterns', 'textures', 'colors', 'wood grain', 'marble', 'color tone', 'finish', 'design code'],
  offer_master: ['offers', 'offer master', 'promotions', 'discounts', 'coupons', 'festive deals', 'sales offers', 'catalog banners', 'banner master', 'special offer', 'deals', 'sale', 'promos']
};

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Check if query is a subsequence of target string (e.g. "si" in "Stock Inward")
 */
function isSubsequence(query, target) {
  let qIdx = 0;
  let tIdx = 0;
  while (qIdx < query.length && tIdx < target.length) {
    if (query[qIdx] === target[tIdx]) {
      qIdx++;
    }
    tIdx++;
  }
  return qIdx === query.length;
}

/**
 * Extract acronym letters from a multi-word string
 * e.g. "Stock Inward" -> "si", "Credit Report" -> "cr"
 */
function getAcronym(str) {
  return str
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((w) => w[0]?.toLowerCase() || '')
    .join('');
}

/**
 * Search and rank screens using maximum possibility matching
 * @param {string} query - user input search text
 * @param {Array} screens - array of screen objects ({ screen_key, screen_name, route_path, icon, category, ... })
 * @returns {Array} sorted screens matching query with match scores and highlights
 */
export function searchScreens(query, screens) {
  if (!Array.isArray(screens)) return [];
  const rawQ = (query || '').trim();
  if (!rawQ) {
    // When no query: return screens sorted in Alphabetical Order (A-Z)
    return [...screens].sort((a, b) => (a.screen_name || '').localeCompare(b.screen_name || ''));
  }

  const q = rawQ.toLowerCase();
  const qTokens = q.split(/\s+/).filter(Boolean);

  const scored = [];

  for (const screen of screens) {
    const name = (screen.screen_name || '').toLowerCase();
    const key = (screen.screen_key || '').toLowerCase();
    const cat = (screen.category || '').toLowerCase();
    const route = (screen.route_path || '').toLowerCase();
    const aliases = SCREEN_ALIASES[screen.screen_key] || [];

    let score = 0;
    let matchType = null;

    // 1. Exact match with screen name
    if (name === q) {
      score = 100;
      matchType = 'exact';
    }
    // 2. Screen name starts with query
    else if (name.startsWith(q)) {
      score = 92;
      matchType = 'prefix';
    }
    // 3. Exact acronym match (e.g. "si" -> "Stock Inward", "sc" -> "Stock Checking")
    else if (getAcronym(name) === q) {
      score = 88;
      matchType = 'acronym';
    }
    // 4. Word boundary / word start in screen name (e.g. "inward" in "Stock Inward")
    else if (name.split(/\s+/).some((w) => w.startsWith(q))) {
      score = 85;
      matchType = 'word_start';
    }
    // 5. Query is a substring of screen name
    else if (name.includes(q)) {
      score = 80;
      matchType = 'substring';
    }
    // 6. Query matches route path (e.g. "/size", "/stock-check")
    else if (route.includes(q) || route.replace('/', '') === q) {
      score = 78;
      matchType = 'route';
    }
    // 7. All search tokens match somewhere in name, category, or aliases
    else if (
      qTokens.length > 1 &&
      qTokens.every(
        (t) =>
          name.includes(t) ||
          cat.includes(t) ||
          aliases.some((a) => a.includes(t))
      )
    ) {
      score = 75;
      matchType = 'all_tokens';
    }
    // 8. Alias / Keyword exact match or startsWith
    else if (aliases.some((a) => a === q || a.startsWith(q))) {
      score = 72;
      matchType = 'alias';
    }
    // 9. Alias substring match
    else if (aliases.some((a) => a.includes(q))) {
      score = 68;
      matchType = 'alias_sub';
    }
    // 10. Category matches query
    else if (cat.startsWith(q) || cat.includes(q)) {
      score = 65;
      matchType = 'category';
    }
    // 11. Subsequence match in screen name (characters appear in order)
    else if (isSubsequence(q, name.replace(/\s+/g, ''))) {
      score = 62;
      matchType = 'subsequence';
    }
    // 12. Typo tolerance: Levenshtein distance <= 2 for words of length >= 4
    else {
      const nameWords = name.split(/\s+/);
      let closestDistance = 999;
      for (const w of nameWords) {
        if (Math.abs(w.length - q.length) <= 2) {
          const dist = levenshteinDistance(q, w);
          if (dist < closestDistance) closestDistance = dist;
        }
      }

      // Also test against aliases
      for (const a of aliases) {
        if (Math.abs(a.length - q.length) <= 2) {
          const dist = levenshteinDistance(q, a);
          if (dist < closestDistance) closestDistance = dist;
        }
      }

      if (closestDistance <= 1) {
        score = 58;
        matchType = 'fuzzy_high';
      } else if (closestDistance === 2 && q.length >= 4) {
        score = 52;
        matchType = 'fuzzy_medium';
      }
    }

    if (score > 0) {
      scored.push({
        ...screen,
        _searchScore: score,
        _matchType: matchType
      });
    }
  }

  // Sort by score descending, then by screen_name ascending
  return scored.sort((a, b) => {
    if (b._searchScore !== a._searchScore) {
      return b._searchScore - a._searchScore;
    }
    return (a.screen_name || '').localeCompare(b.screen_name || '');
  });
}

/**
 * Group screens alphabetically by first letter (A-Z)
 */
export function groupScreensAlphabetically(screens) {
  if (!Array.isArray(screens)) return {};
  const groups = {};
  
  const sorted = [...screens].sort((a, b) =>
    (a.screen_name || '').localeCompare(b.screen_name || '')
  );

  for (const s of sorted) {
    const firstChar = (s.screen_name || '').charAt(0).toUpperCase() || '#';
    const key = /[A-Z]/.test(firstChar) ? firstChar : '#';
    if (!groups[key]) groups[key] = [];
    groups[key].push(s);
  }

  return groups;
}
