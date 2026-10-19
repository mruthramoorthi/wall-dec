const brainPool = require('../config/brainDb.cjs');

async function seedAllMastersBrain() {
  const conn = await brainPool.getConnection();
  try {
    console.log('=== SEEDING SOFTWARE AI BRAIN FOR ALL ERP MASTERS ===');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    // 1. Modules
    console.log('1. Upserting Business Modules...');
    const modules = [
      ['MOD-CMP', 'Enterprise & Company Profile', 'Governs statutory identity, GST registration, tax percentages, communication servers, and branding assets.'],
      ['MOD-EMP', 'Human Resources & Staff', 'Employee directory, login credentials, designations, and departmental assignments.'],
      ['MOD-SEC', 'Security & Access Governance', 'Role-based access control (RBAC), menu rights, permission limits, and backdating policies.'],
      ['MOD-INV', 'Inventory & Suppliers', 'Raw material specifications, supplier dealer accounts, stock inwards, and warehouse audits.'],
      ['MOD-CAT', 'Product Catalog & Taxonomy', 'Decorative wall panel surface catalog, branding codes, HSN tax categories, and artistic design patterns.'],
      ['MOD-SAL', 'Sales, Billing & Pricing', 'Counter checkout, customer profiles, dynamic price tiering, and receivable ledgers.'],
      ['MOD-MKT', 'Marketing & Promotions', 'Time-sensitive promotional banners, quantity tier discounts, and catalog flash badges.'],
      ['MOD-EXP', 'Expense & Cost Center', 'Taxonomy and control of daily operational, freight, logistics, and store overhead expenses.'],
      ['MOD-TRS', 'Treasury & Settlement', 'Payment tenders, customer advance accounting, and cash receipt channels.'],
      ['MOD-BNK', 'Banking & Accounts', 'Commercial accounts, IFSC routing, dynamic merchant payment QR, and financial reconciliation.']
    ];

    for (const [id, name, desc] of modules) {
      await conn.query(`
        INSERT INTO business_modules (module_id, module_name, business_purpose, status)
        VALUES (?, ?, ?, 'ACTIVE')
        ON DUPLICATE KEY UPDATE module_name = VALUES(module_name), business_purpose = VALUES(business_purpose)
      `, [id, name, desc]);
    }

    // 2. All 14 Masters in pages table
    console.log('2. Upserting All Master Pages...');
    const pages = [
      {
        code: 'PG-CMP',
        name: 'Company Master',
        module: 'MOD-CMP',
        route: '/company',
        owner: 'Enterprise & Company Profile',
        purpose: 'Single corporate identity entity configuring official company registration, statutory GSTIN, tax defaults (CGST/SGST/IGST), SMTP email credentials, and platform branding.',
        ai: 'Central statutory entity governing enterprise identity, tax jurisdiction, communication gateways, and invoice branding.'
      },
      {
        code: 'PG-EMP',
        name: 'Employee Master',
        module: 'MOD-EMP',
        route: '/employee',
        owner: 'Human Resources & Staff',
        purpose: 'Maintains internal staff personnel records, system login access credentials, department designations, contact details, and assigned roles.',
        ai: 'Personnel directory and authentication registry managing authorized operational users, credentials, and roles.'
      },
      {
        code: 'PG-ROL',
        name: 'Role Master',
        module: 'MOD-SEC',
        route: '/role-master',
        owner: 'Security & Access Governance',
        purpose: 'Defines organizational job responsibilities, operational personas (Super Admin, Sales, Cashier, Inventory), and system access boundaries.',
        ai: 'Security role taxonomy determining system governance layers and baseline authorization boundaries.'
      },
      {
        code: 'PG-SCR',
        name: 'Screen Rights Master',
        module: 'MOD-SEC',
        route: '/screen-rights',
        owner: 'Security & Access Governance',
        purpose: 'Fine-grained matrix assigning view, create, edit, delete, print, and date-change rights for each role across every system screen.',
        ai: 'Granular RBAC entitlement matrix controlling operational actions, backdating rules, and UI screen visibility.'
      },
      {
        code: 'PG-BNK',
        name: 'Bank Master',
        module: 'MOD-BNK',
        route: '/bank-master',
        owner: 'Banking & Accounts',
        purpose: 'Manages commercial bank accounts, branch IFSCs, UPI IDs, and default merchant payment QR codes.',
        ai: 'Banking and treasury master maintaining institutional accounts and electronic payout/receipt routing.'
      },
      {
        code: 'PG-PAY',
        name: 'Payment Mode Master',
        module: 'MOD-TRS',
        route: '/transaction-master',
        owner: 'Treasury & Settlement',
        purpose: 'Governs supported financial settlement methods (Cash, UPI, NEFT, Cheque, Customer Credit).',
        ai: 'Payment tender catalog defining accepted cashier settlement channels and ledger destinations.'
      },
      {
        code: 'PG-EXC',
        name: 'Expense Category Master',
        module: 'MOD-EXP',
        route: '/expense-category-master',
        owner: 'Expense & Cost Center',
        purpose: 'Standardized classification taxonomy for operational, logistics, and store overhead expenditures.',
        ai: 'Expenditure classification hierarchy maintaining operational cost centers and ledger heads.'
      },
      {
        code: 'PG-SIZ',
        name: 'Size Master',
        module: 'MOD-INV',
        route: '/size-master',
        owner: 'Inventory & Catalog',
        purpose: 'Single source of truth for sheet dimensions (length, width, thickness, unit) for decorative panels, louvers, and sheets.',
        ai: 'Dimensional specifications registry providing standard panel surface measurements and calculated square footage.'
      },
      {
        code: 'PG-DLR',
        name: 'Dealer Master',
        module: 'MOD-INV',
        route: '/dealer',
        owner: 'Inventory & Suppliers',
        purpose: 'Maintains verified raw material suppliers and panel distributors, tracking supplier codes, contact details, GSTIN, and municipal location.',
        ai: 'Vendor and supplier registry managing merchant relationships, procurement codes, and statutory GST credentials.'
      },
      {
        code: 'PG-CUS',
        name: 'Customer Master',
        module: 'MOD-SAL',
        route: '/customer',
        owner: 'Sales, Billing & Pricing',
        purpose: 'Central CRM directory of retail and contractor clients, recording unique mobile identifiers, delivery addresses, and city locations.',
        ai: 'Client master catalog maintaining purchaser profiles, contact points, and shipping destination addresses.'
      },
      {
        code: 'PG-RAT',
        name: 'Rate Master',
        module: 'MOD-SAL',
        route: '/rate-master',
        owner: 'Sales, Billing & Pricing',
        purpose: 'Manages unit purchase costs, retail selling rates, maximum retail prices (MRP), and gross profit margins across product, design, and size variants.',
        ai: 'Pricing and commercial rates governance engine tracking buy rates, counter margins, and maximum retail prices.'
      },
      {
        code: 'PG-PRD',
        name: 'Product Name Master',
        module: 'MOD-CAT',
        route: '/product-name-master',
        owner: 'Product Catalog & Taxonomy',
        purpose: 'Primary decorative surface product line catalog (e.g. PVC Charcoal Sheet, Acrylic Panel, Acoustic Louver), defining product SKU prefixes and statutory HSN codes.',
        ai: 'Product line classification catalog defining decorative material categories, brand prefixes, and HSN codes.'
      },
      {
        code: 'PG-DSG',
        name: 'Design Name Master',
        module: 'MOD-CAT',
        route: '/design-name-master',
        owner: 'Product Catalog & Taxonomy',
        purpose: 'Artistic pattern and texture library (e.g. Royal Statuario, Teak Wood, Charcoal Wave), linked to parent product families with color tone tags.',
        ai: 'Design finish and aesthetic texture directory mapping decorative visual patterns to parent product lines.'
      },
      {
        code: 'PG-OFR',
        name: 'Offers & Promotions Master',
        module: 'MOD-MKT',
        route: '/offer-master',
        owner: 'Marketing & Promotions',
        purpose: 'Administers seasonal discount promotions, minimum quantity threshold tiers, catalog banner highlights, and percentage/fixed price incentives.',
        ai: 'Promotional rules engine configuring customer incentive campaigns, volume thresholds, and promotional catalog badges.'
      }
    ];

    for (const p of pages) {
      await conn.query(`
        INSERT INTO pages (page_code, page_name, page_type, module_id, route_path, purpose, ai_purpose, owner_module, status, approval_status)
        VALUES (?, ?, 'MASTER', ?, ?, ?, ?, ?, 'ACTIVE', 'PENDING_APPROVAL')
        ON DUPLICATE KEY UPDATE 
          page_name = VALUES(page_name),
          module_id = VALUES(module_id),
          route_path = VALUES(route_path),
          purpose = VALUES(purpose),
          ai_purpose = VALUES(ai_purpose),
          owner_module = VALUES(owner_module)
      `, [p.code, p.name, p.module, p.route, p.purpose, p.ai, p.owner]);
    }

    // 3. Intrinsic Field Standards for ALL 14 Masters
    console.log('3. Upserting Comprehensive Intrinsic Field Standards...');
    const fields = [
      // --- PG-CMP (Company Master) ---
      {
        id: 'FLD-CMP-01', page: 'PG-CMP', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier standard. Formatted as 5 hyphen-separated groups: 8-4-4-4-12.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '550e8400-e29b-41d4-a716-446655440000',
        computed: 0, formula: null, deps: null,
        purpose: 'Immutable primary key identifying the enterprise corporate entity across all accounting modules.'
      },
      {
        id: 'FLD-CMP-02', page: 'PG-CMP', name: 'company_name', type: 'text', req: 1,
        format: '3 to 100 Characters Legal Entity Name', rules: 'Length 3-100 characters, alphanumeric and corporate characters (&, ., ,)',
        behavior: 'Statutory registered trade title of the organization printed as header on invoices and delivery challans.',
        regex: '^[A-Za-z0-9 .,&\'()-]{3,100}$', example: 'Wall Dec Decor Surfaces LLP',
        computed: 0, formula: null, deps: null,
        purpose: 'Legal trading title rendered on tax invoices, delivery challans, and customer receipts.'
      },
      {
        id: 'FLD-CMP-03', page: 'PG-CMP', name: 'mobile_number', type: 'text', req: 1,
        format: '10 Digits Starting with 6-9', rules: 'Exactly 10 numeric digits, leading digit must be 6, 7, 8, or 9',
        behavior: 'Indian National Telecom Numbering Plan format. 10 consecutive digits without country prefix.',
        regex: '^[6-9]\\d{9}$', example: '9840123456',
        computed: 0, formula: null, deps: null,
        purpose: 'Primary corporate business contact telephone for official WhatsApp notifications and order queries.'
      },
      {
        id: 'FLD-CMP-04', page: 'PG-CMP', name: 'email', type: 'text', req: 0,
        format: 'username@domain.tld', rules: 'Standard RFC5322 syntax, max 120 characters',
        behavior: 'Corporate communication mailbox with mailbox username, @ symbol, domain name, and valid top-level domain.',
        regex: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$', example: 'contact@walldec.com',
        computed: 0, formula: null, deps: null,
        purpose: 'Official electronic mail destination for daily sales summaries, billing copies, and system alert notifications.'
      },
      {
        id: 'FLD-CMP-05', page: 'PG-CMP', name: 'address', type: 'text', req: 1,
        format: 'Multi-line Street Address', rules: 'Length 5-255 characters, descriptive premise location',
        behavior: 'Physical commercial showroom / warehouse premises address with building number, street name, and landmark.',
        regex: '^[A-Za-z0-9 ,./#\'-]{5,255}$', example: 'Plot 42, Industrial Estate, Main Road',
        computed: 0, formula: null, deps: null,
        purpose: 'Registered physical place of business required by tax authorities to be declared on invoices.'
      },
      {
        id: 'FLD-CMP-06', page: 'PG-CMP', name: 'pincode', type: 'text', req: 1,
        format: '6 Digits Numeric (1-9 Start)', rules: 'Exactly 6 digits, first digit between 1 and 9',
        behavior: 'Indian Postal Index Number. 1st digit: Postal zone; 2nd: Sub-zone; 3rd: Sorting district; Last 3: Delivery office.',
        regex: '^[1-9][0-9]{5}$', example: '600001',
        computed: 0, formula: null, deps: null,
        purpose: 'Postal index routing commercial delivery logistics and validating state tax rates.'
      },
      {
        id: 'FLD-CMP-07', page: 'PG-CMP', name: 'city', type: 'text', req: 1,
        format: 'Municipality / City Name', rules: 'Length 2-100 characters, alphabetic and spaces',
        behavior: 'Municipal corporation or town where the company showroom/warehouse operates.',
        regex: '^[A-Za-z .]{2,100}$', example: 'Chennai',
        computed: 0, formula: null, deps: null,
        purpose: 'Statutory city jurisdiction for billing jurisdiction and local freight calculations.'
      },
      {
        id: 'FLD-CMP-08', page: 'PG-CMP', name: 'state', type: 'text', req: 1,
        format: 'Indian State / UT Name', rules: 'Length 2-100 characters, standard Indian state name',
        behavior: 'Indian federated state establishing whether sales are intra-state (CGST+SGST) or inter-state (IGST).',
        regex: '^[A-Za-z ]{2,100}$', example: 'Tamil Nadu',
        computed: 0, formula: null, deps: null,
        purpose: 'Tax jurisdiction boundary determining GST classification (CGST/SGST vs IGST).'
      },
      {
        id: 'FLD-CMP-09', page: 'PG-CMP', name: 'is_gst_registered', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 (Unregistered) or 1 (Registered)',
        behavior: 'Declares whether enterprise is formally registered under the Indian Goods and Services Tax Act.',
        regex: '^[01]$', example: '1',
        computed: 0, formula: null, deps: null,
        purpose: 'Dictates whether the billing system computes tax components and validates GSTIN.'
      },
      {
        id: 'FLD-CMP-10', page: 'PG-CMP', name: 'gstin', type: 'text', req: 0,
        format: '22AAAAA0000A1Z5', rules: 'Exactly 15 characters, uppercase alphanumeric standard Indian GSTIN',
        behavior: 'Length: 15 chars. Chars 1-2: State code; 3-12: 10-char PAN; 13: Entity code (1-9, A-Z); 14: Default Z; 15: Check digit.',
        regex: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$', example: '33ABCDE1234F1Z5',
        computed: 0, formula: null, deps: null,
        purpose: 'Statutory corporate GST number printed on all B2B invoices and used for GSTR-1 filings.'
      },
      {
        id: 'FLD-CMP-11', page: 'PG-CMP', name: 'cgst_percent', type: 'number', req: 1,
        format: 'Decimal Percentage (0.00 to 28.00)', rules: 'Positive decimal with up to 2 decimal places',
        behavior: 'Central Goods and Services Tax percentage levied on intra-state supplies.',
        regex: '^\\d+(\\.\\d{1,2})?$', example: '9.00',
        computed: 0, formula: null, deps: null,
        purpose: 'Base central government tax rate applied to billing line items.'
      },
      {
        id: 'FLD-CMP-12', page: 'PG-CMP', name: 'sgst_percent', type: 'number', req: 1,
        format: 'Decimal Percentage (0.00 to 28.00)', rules: 'Positive decimal with up to 2 decimal places',
        behavior: 'State Goods and Services Tax percentage levied on intra-state supplies.',
        regex: '^\\d+(\\.\\d{1,2})?$', example: '9.00',
        computed: 0, formula: null, deps: null,
        purpose: 'Base state government tax rate applied to billing line items.'
      },
      {
        id: 'FLD-CMP-13', page: 'PG-CMP', name: 'igst_percent', type: 'number', req: 1,
        format: 'Derived Decimal Percentage', rules: 'Sum of CGST and SGST percentages',
        behavior: 'Integrated GST percentage applied to out-of-state customer transactions. Derived via formula cgst_percent + sgst_percent.',
        regex: '^\\d+(\\.\\d{1,2})?$', example: '18.00',
        computed: 1, formula: 'cgst_percent + sgst_percent', deps: 'cgst_percent, sgst_percent',
        purpose: 'Statutory combined inter-state tax rate automatically calculated from intra-state components.'
      },

      // --- PG-EMP (Employee Master) ---
      {
        id: 'FLD-EMP-01', page: 'PG-EMP', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
        computed: 0, formula: null, deps: null,
        purpose: 'Immutable primary key for staff member records.'
      },
      {
        id: 'FLD-EMP-02', page: 'PG-EMP', name: 'employee_code', type: 'text', req: 1,
        format: 'EMP0000 (Prefix + 3-6 Digits)', rules: 'Alphanumeric uppercase string starting with EMP followed by sequential digits',
        behavior: 'Standard organizational employee ID. Prefix EMP designating company staff, followed by unique numeric serial.',
        regex: '^EMP\\d{3,6}$', example: 'EMP001',
        computed: 0, formula: null, deps: null,
        purpose: 'Human-readable staff badge code used on timecards, commission logs, and order audits.'
      },
      {
        id: 'FLD-EMP-03', page: 'PG-EMP', name: 'employee_name', type: 'text', req: 1,
        format: 'Full Personal Name', rules: 'Length 2-100 characters, alphabetic letters and spaces',
        behavior: 'Legal given name and surname of the staff member.',
        regex: '^[A-Za-z .]{2,100}$', example: 'Rajesh Kumar',
        computed: 0, formula: null, deps: null,
        purpose: 'Staff identification for invoice sales attribution, ledger vouchers, and user profile display.'
      },
      {
        id: 'FLD-EMP-04', page: 'PG-EMP', name: 'mobile_number', type: 'text', req: 1,
        format: '10 Digits Starting with 6-9', rules: 'Exactly 10 numeric digits, leading digit 6, 7, 8, or 9',
        behavior: 'Personal mobile telephone number for staff OTP login verification and WhatsApp notices.',
        regex: '^[6-9]\\d{9}$', example: '9841123456',
        computed: 0, formula: null, deps: null,
        purpose: 'Unique contact number used as primary identity for two-factor authentication and shift contact.'
      },
      {
        id: 'FLD-EMP-05', page: 'PG-EMP', name: 'username', type: 'text', req: 0,
        format: 'Lowercase Alphanumeric Handle', rules: 'Length 3-30 characters, lowercase letters, numbers, and underscores',
        behavior: 'Unique system login handle used alongside password hash for ERP session creation.',
        regex: '^[a-z0-9_]{3,30}$', example: 'rajesh_sales',
        computed: 0, formula: null, deps: null,
        purpose: 'System credentials handle for logging into the web application.'
      },
      {
        id: 'FLD-EMP-06', page: 'PG-EMP', name: 'role_designation', type: 'text', req: 0,
        format: 'Job Designation Title', rules: 'Length 2-100 characters descriptive title',
        behavior: 'Company organizational position (e.g. Senior Cashier, Floor Manager, Inventory Specialist).',
        regex: '^[A-Za-z0-9 /_-]{2,100}$', example: 'Senior Sales Executive',
        computed: 0, formula: null, deps: null,
        purpose: 'Business title displayed on staff roster, authorization slips, and printable invoices.'
      },

      // --- PG-ROL (Role Master) ---
      {
        id: 'FLD-ROL-01', page: 'PG-ROL', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '3200d270-065b-4349-877d-8602af0d6dc7',
        computed: 0, formula: null, deps: null,
        purpose: 'Unique technical identifier for system permission roles.'
      },
      {
        id: 'FLD-ROL-02', page: 'PG-ROL', name: 'role_name', type: 'text', req: 1,
        format: 'UPPERCASE_SNAKE_CASE Title', rules: 'Length 3-50 characters, letters, digits, and underscores, unique',
        behavior: 'Standard security identifier representing a business authorization persona (e.g. SUPER_ADMIN, CASHIER).',
        regex: '^[A-Za-z0-9 _-]{3,50}$', example: 'SALES_EXECUTIVE',
        computed: 0, formula: null, deps: null,
        purpose: 'Role authorization key used in middleware and screen permission matrices.'
      },
      {
        id: 'FLD-ROL-03', page: 'PG-ROL', name: 'description', type: 'text', req: 0,
        format: 'Descriptive Text', rules: 'Max 255 characters',
        behavior: 'Human summary of duties and operational permissions granted to this persona.',
        regex: '^[A-Za-z0-9 .,/()_-]{0,255}$', example: 'Authorized to generate counter quotes, bills, and collect customer payments',
        computed: 0, formula: null, deps: null,
        purpose: 'Documents organizational intent and boundary rules for role assignments.'
      },
      {
        id: 'FLD-ROL-04', page: 'PG-ROL', name: 'is_system', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1. System roles cannot be renamed or deleted',
        behavior: 'Protection flag for built-in administrative roles that are hardcoded into security checks.',
        regex: '^[01]$', example: '1',
        computed: 0, formula: null, deps: null,
        purpose: 'Guards critical baseline system roles (Super Admin) from accidental deletion or disruption.'
      },

      // --- PG-SCR (Screen Rights Master) ---
      {
        id: 'FLD-SCR-01', page: 'PG-SCR', name: 'role_name', type: 'text', req: 1,
        format: 'Role Identifier Reference', rules: 'References valid role_master.role_name',
        behavior: 'The organizational role to which granular screen execution rights are assigned.',
        regex: '^[A-Za-z0-9 _-]{3,50}$', example: 'OPERATOR',
        computed: 0, formula: null, deps: null,
        purpose: 'Specifies the security role being configured in the access matrix.'
      },
      {
        id: 'FLD-SCR-02', page: 'PG-SCR', name: 'screen_key', type: 'text', req: 1,
        format: 'System Screen Identifier', rules: 'References screen_master.screen_key (e.g. billing, rate_master)',
        behavior: 'Unique route key identifying the ERP screen or functional module being governed.',
        regex: '^[a-z0-9_]{2,50}$', example: 'billing',
        computed: 0, formula: null, deps: null,
        purpose: 'Identifies the application resource whose operational buttons are governed.'
      },
      {
        id: 'FLD-SCR-03', page: 'PG-SCR', name: 'screen_access', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 (Hidden/Forbidden) or 1 (Visible/Allowed)',
        behavior: 'Determines whether the screen appears in the navigation sidebar / launcher and is accessible.',
        regex: '^[01]$', example: '1',
        computed: 0, formula: null, deps: null,
        purpose: 'Top-level gatekeeper controlling whether the user can open this page.'
      },
      {
        id: 'FLD-SCR-04', page: 'PG-SCR', name: 'can_edit', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1',
        behavior: 'Enables or disables form submission, modal save buttons, and PUT/PATCH API calls.',
        regex: '^[01]$', example: '1',
        computed: 0, formula: null, deps: null,
        purpose: 'Prevents unauthorized operators from mutating committed data.'
      },
      {
        id: 'FLD-SCR-05', page: 'PG-SCR', name: 'can_delete', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1',
        behavior: 'Enables or disables delete buttons and soft/hard deactivation actions.',
        regex: '^[01]$', example: '0',
        computed: 0, formula: null, deps: null,
        purpose: 'Strictly restricts data purge authority to managers and administrators.'
      },
      {
        id: 'FLD-SCR-06', page: 'PG-SCR', name: 'can_date_change', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1',
        behavior: 'Controls whether the user is permitted to backdate bills, expenses, or inventory inward vouchers.',
        regex: '^[01]$', example: '0',
        computed: 0, formula: null, deps: null,
        purpose: 'Protects ledger audit timeline integrity by preventing non-privileged backdating.'
      },

      // --- PG-DLR (Dealer Master) ---
      {
        id: 'FLD-DLR-01', page: 'PG-DLR', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '7d11627f-d1ee-432c-8b2c-a245f2c63435',
        computed: 0, formula: null, deps: null,
        purpose: 'Unique identifier for suppliers and product manufacturers.'
      },
      {
        id: 'FLD-DLR-02', page: 'PG-DLR', name: 'dealer_name', type: 'text', req: 1,
        format: 'Alphabets Only (No Spaces)', rules: 'Strictly alphabetic letters [A-Za-z], no spaces, unique',
        behavior: 'Single-word commercial brand identifier for supplier (e.g. RoyalDecor, Greenlam).',
        regex: '^[A-Za-z]+$', example: 'GreenlamDecor',
        computed: 0, formula: null, deps: null,
        purpose: 'Supplier trading name utilized in purchase inwards, purchase orders, and AP ledgers.'
      },
      {
        id: 'FLD-DLR-03', page: 'PG-DLR', name: 'dealer_code', type: 'text', req: 1,
        format: 'Exactly 5 Characters Alphanumeric', rules: 'Length strictly 5 characters, alphanumeric uppercase',
        behavior: 'Compact 5-character shorthand vendor code used on stock barcodes and inventory batch labels.',
        regex: '^[A-Za-z0-9]{5}$', example: 'DLR01',
        computed: 0, formula: null, deps: null,
        purpose: 'Concise supplier code encoded onto inward stock labels and purchase reference lines.'
      },
      {
        id: 'FLD-DLR-04', page: 'PG-DLR', name: 'mobile_number', type: 'text', req: 1,
        format: '10 Digits Starting with 6-9', rules: 'Exactly 10 numeric digits',
        behavior: 'Supplier sales representative or dispatch coordinator mobile contact number.',
        regex: '^[6-9]\\d{9}$', example: '9940123456',
        computed: 0, formula: null, deps: null,
        purpose: 'Direct communications channel for purchase order dispatches and payment advice.'
      },
      {
        id: 'FLD-DLR-05', page: 'PG-DLR', name: 'gstin', type: 'text', req: 0,
        format: '22AAAAA0000A1Z5', rules: '15 characters uppercase alphanumeric Indian GSTIN standard',
        behavior: 'Standard Indian GSTIN of the vendor. Enables Input Tax Credit (ITC) reconciliation in accounting.',
        regex: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$', example: '33AAACG1234M1Z8',
        computed: 0, formula: null, deps: null,
        purpose: 'Statutory supplier tax ID required for claiming Input Tax Credit (ITC) on inward raw materials.'
      },
      {
        id: 'FLD-DLR-06', page: 'PG-DLR', name: 'city', type: 'text', req: 1,
        format: 'City / Municipality Name', rules: 'Length 2-100 characters',
        behavior: 'Supplier manufacturing hub or dispatch terminal city.',
        regex: '^[A-Za-z .]{2,100}$', example: 'Mumbai',
        computed: 0, formula: null, deps: null,
        purpose: 'Logistics dispatch origin and jurisdictional tax verification.'
      },

      // --- PG-CUS (Customer Master) ---
      {
        id: 'FLD-CUS-01', page: 'PG-CUS', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '995a0a4e-0c9d-4089-a6ed-e7e2344ef6f6',
        computed: 0, formula: null, deps: null,
        purpose: 'Primary key linking customer profiles to sales bills, advances, and receivable ledgers.'
      },
      {
        id: 'FLD-CUS-02', page: 'PG-CUS', name: 'customer_name', type: 'text', req: 1,
        format: 'Individual / Company Customer Name', rules: 'Length 2-100 characters',
        behavior: 'Given name of homeowner, architect, interior contractor, or retail purchaser.',
        regex: '^[A-Za-z0-9 .,\'-]{2,100}$', example: 'Vikram Sundaram',
        computed: 0, formula: null, deps: null,
        purpose: 'Client name printed on bills, delivery receipts, and credit statements.'
      },
      {
        id: 'FLD-CUS-03', page: 'PG-CUS', name: 'mobile_number', type: 'text', req: 1,
        format: '10 Digits Starting with 6-9', rules: 'Exactly 10 numeric digits, leading digit 6, 7, 8, or 9, unique per customer',
        behavior: 'Primary Indian mobile number used as instant lookup key during point-of-sale checkout.',
        regex: '^[6-9]\\d{9}$', example: '9840987654',
        computed: 0, formula: null, deps: null,
        purpose: 'Universal CRM index for rapid checkout lookup, WhatsApp bill PDF delivery, and loyalty credits.'
      },
      {
        id: 'FLD-CUS-04', page: 'PG-CUS', name: 'pincode', type: 'text', req: 0,
        format: '6 Digits Numeric', rules: 'Exactly 6 digits, first digit 1-9',
        behavior: 'Delivery location postal index.',
        regex: '^[1-9][0-9]{5}$', example: '600028',
        computed: 0, formula: null, deps: null,
        purpose: 'Directs logistics shipping zones and delivery fee computations.'
      },
      {
        id: 'FLD-CUS-05', page: 'PG-CUS', name: 'city', type: 'text', req: 0,
        format: 'City / Municipality Name', rules: 'Length 2-100 characters',
        behavior: 'Customer residence or project site municipality.',
        regex: '^[A-Za-z .]{2,100}$', example: 'Chennai',
        computed: 0, formula: null, deps: null,
        purpose: 'Locality mapping for dispatch scheduling and regional sales analysis.'
      },

      // --- PG-RAT (Rate Master) ---
      {
        id: 'FLD-RAT-01', page: 'PG-RAT', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '861da097-7bfa-48e2-98a3-f9990a769fb3',
        computed: 0, formula: null, deps: null,
        purpose: 'Primary key for stock rate matrix entries.'
      },
      {
        id: 'FLD-RAT-02', page: 'PG-RAT', name: 'purchase_rate', type: 'number', req: 1,
        format: 'Decimal Currency Value (INR)', rules: 'Positive decimal >= 0.00, 2 decimal places',
        behavior: 'Procurement unit cost per panel/sheet paid to suppliers during inward purchase.',
        regex: '^\\d+(\\.\\d{1,2})?$', example: '450.00',
        computed: 0, formula: null, deps: null,
        purpose: 'Cost of goods sold (COGS) baseline and gross margin denominator.'
      },
      {
        id: 'FLD-RAT-03', page: 'PG-RAT', name: 'selling_rate', type: 'number', req: 1,
        format: 'Decimal Currency Value (INR)', rules: 'Positive decimal >= purchase_rate, 2 decimal places',
        behavior: 'Standard counter selling price charged to retail customers and contractors.',
        regex: '^\\d+(\\.\\d{1,2})?$', example: '650.00',
        computed: 0, formula: null, deps: null,
        purpose: 'Default billing rate populated automatically into checkout line items.'
      },
      {
        id: 'FLD-RAT-04', page: 'PG-RAT', name: 'mrp', type: 'number', req: 1,
        format: 'Decimal Currency Value (INR)', rules: 'Positive decimal >= selling_rate, 2 decimal places',
        behavior: 'Maximum Retail Price printed on packaging. Regulatory ceiling price under Legal Metrology Act.',
        regex: '^\\d+(\\.\\d{1,2})?$', example: '800.00',
        computed: 0, formula: null, deps: null,
        purpose: 'Maximum statutory consumer price displayed to show customer savings.'
      },
      {
        id: 'FLD-RAT-05', page: 'PG-RAT', name: 'profit_margin_percent', type: 'number', req: 1,
        format: 'Derived Percentage Value', rules: 'Computed percentage: round(((selling_rate - purchase_rate) / purchase_rate) * 100, 2)',
        behavior: 'Markup profitability percentage calculated dynamically from commercial rates.',
        regex: '^-?\\d+(\\.\\d{1,2})?$', example: '44.44',
        computed: 1, formula: 'round(((selling_rate - purchase_rate) / purchase_rate) * 100, 2)', deps: 'selling_rate, purchase_rate',
        purpose: 'Financial metric indicating real-time commercial profitability of product variants.'
      },

      // --- PG-PRD (Product Name Master) ---
      {
        id: 'FLD-PRD-01', page: 'PG-PRD', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '0b91967e-a0dd-4c6e-a63b-048012effb48',
        computed: 0, formula: null, deps: null,
        purpose: 'Primary key for top-level decorative surface product families.'
      },
      {
        id: 'FLD-PRD-02', page: 'PG-PRD', name: 'product_name', type: 'text', req: 1,
        format: 'Product Line Title', rules: 'Length 2-150 characters, unique non-empty string',
        behavior: 'Commercial material family (e.g. PVC Fluted Louver Panel, Acrylic High Gloss Sheet, Charcoal Interior Plank).',
        regex: '^[A-Za-z0-9 /()_-]{2,150}$', example: 'PVC Charcoal Sheet',
        computed: 0, formula: null, deps: null,
        purpose: 'Primary categorization label grouping textures and designs under a single material family.'
      },
      {
        id: 'FLD-PRD-03', page: 'PG-PRD', name: 'product_code', type: 'text', req: 0,
        format: 'Uppercase SKU Prefix', rules: 'Length 2-50 characters alphanumeric',
        behavior: 'Short product code prefix used in automated barcode generation and inventory tagging.',
        regex: '^[A-Z0-9_-]{2,50}$', example: 'PRD-PVC',
        computed: 0, formula: null, deps: null,
        purpose: 'Concise catalog code used in fast-entry POS keyboards and stock barcodes.'
      },
      {
        id: 'FLD-PRD-04', page: 'PG-PRD', name: 'hsn_code', type: 'text', req: 0,
        format: '4 to 8 Digits HSN Code', rules: 'Strictly numeric digits, length 4, 6, or 8 characters',
        behavior: 'Indian Harmonized System of Nomenclature code for tariff and tax categorization.',
        regex: '^\\d{4,8}$', example: '392099',
        computed: 0, formula: null, deps: null,
        purpose: 'Statutory tariff classification printed on GST invoices for tax audit compliance.'
      },
      {
        id: 'FLD-PRD-05', page: 'PG-PRD', name: 'is_active', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1, default 1',
        behavior: 'Soft visibility status in billing dropdowns and e-commerce catalog.',
        regex: '^[01]$', example: '1',
        computed: 0, formula: null, deps: null,
        purpose: 'Controls active commercial availability without breaking historical sales ledgers.'
      },

      // --- PG-DSG (Design Name Master) ---
      {
        id: 'FLD-DSG-01', page: 'PG-DSG', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '41f8a45e-e4e4-4724-b1ed-6f0395c1da65',
        computed: 0, formula: null, deps: null,
        purpose: 'Primary key for artistic surface textures and patterns.'
      },
      {
        id: 'FLD-DSG-02', page: 'PG-DSG', name: 'design_name', type: 'text', req: 1,
        format: 'Aesthetic Design Finish Title', rules: 'Length 2-150 characters, unique per product',
        behavior: 'Marketing pattern title (e.g. Italian Statuario Marble, Brushed Gold Metallic, Rustic Walnut Wood).',
        regex: '^[A-Za-z0-9 .,/()_-]{2,150}$', example: 'Statuario Marble White',
        computed: 0, formula: null, deps: null,
        purpose: 'Decorative pattern chosen by architects and clients for wall cladding installations.'
      },
      {
        id: 'FLD-DSG-03', page: 'PG-DSG', name: 'design_code', type: 'text', req: 0,
        format: 'Pattern Catalog Code', rules: 'Length 2-100 characters alphanumeric',
        behavior: 'Physical swatch book or manufacturer catalog code (e.g. WD-8041, LK-902).',
        regex: '^[A-Za-z0-9 _-]{2,100}$', example: 'WD-8041',
        computed: 0, formula: null, deps: null,
        purpose: 'Direct correlation code to physical sample binders carried by sales executives.'
      },
      {
        id: 'FLD-DSG-04', page: 'PG-DSG', name: 'product_name_uid', type: 'uuid', req: 1,
        format: 'Parent Product UUID', rules: 'References product_name_master.uid',
        behavior: 'Foreign key establishing which material family this pattern belongs to.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '0b91967e-a0dd-4c6e-a63b-048012effb48',
        computed: 0, formula: null, deps: null,
        purpose: 'Parent product classification linking the design to its underlying base material.'
      },
      {
        id: 'FLD-DSG-05', page: 'PG-DSG', name: 'color_tone', type: 'text', req: 0,
        format: 'Color Palette Tag', rules: 'Length 2-100 characters',
        behavior: 'Dominant hue category for catalog search filters (e.g. Natural Wood, Marble White, Dark Charcoal).',
        regex: '^[A-Za-z0-9 /_-]{2,100}$', example: 'Marble White',
        computed: 0, formula: null, deps: null,
        purpose: 'Taxonomy filter facilitating fast customer visual filtering during design selection.'
      },

      // --- PG-OFR (Offers & Promotions Master) ---
      {
        id: 'FLD-OFR-01', page: 'PG-OFR', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: 'a650385a-a469-4437-817c-559d82f75b6d',
        computed: 0, formula: null, deps: null,
        purpose: 'Primary key for marketing promotional rules.'
      },
      {
        id: 'FLD-OFR-02', page: 'PG-OFR', name: 'title', type: 'text', req: 1,
        format: 'Promotional Campaign Title', rules: 'Length 3-150 characters descriptive text',
        behavior: 'Public campaign title displayed in customer catalog and promotional flyers.',
        regex: '^[A-Za-z0-9 .,!%\'()_-]{3,150}$', example: 'Diwali Festive Mega Discount',
        computed: 0, formula: null, deps: null,
        purpose: 'Marketing campaign title communicating consumer benefit.'
      },
      {
        id: 'FLD-OFR-03', page: 'PG-OFR', name: 'discount_type', type: 'text', req: 1,
        format: 'percentage OR fixed_amount', rules: 'Strictly either "percentage" or "fixed_amount"',
        behavior: 'Mathematical formula method for applying discount deduction to eligible order items.',
        regex: '^(percentage|fixed_amount)$', example: 'percentage',
        computed: 0, formula: null, deps: null,
        purpose: 'Determines whether price deduction is calculated as percentage or currency rebate.'
      },
      {
        id: 'FLD-OFR-04', page: 'PG-OFR', name: 'discount_value', type: 'number', req: 1,
        format: 'Decimal Value >= 0.00', rules: 'Positive decimal number. If percentage: <= 100.00',
        behavior: 'Quantitative reduction factor (e.g. 15.00% or ₹150.00 fixed rebate).',
        regex: '^\\d+(\\.\\d{1,2})?$', example: '15.00',
        computed: 0, formula: null, deps: null,
        purpose: 'Discount multiplier or fixed currency rebate subtracted from checkout total.'
      },
      {
        id: 'FLD-OFR-05', page: 'PG-OFR', name: 'min_qty', type: 'number', req: 1,
        format: 'Positive Integer >= 1', rules: 'Strictly positive integer digits',
        behavior: 'Minimum purchase volume threshold required to trigger this campaign rule.',
        regex: '^[1-9]\\d*$', example: '10',
        computed: 0, formula: null, deps: null,
        purpose: 'Enforces volume bulk purchase eligibility for wholesale pricing.'
      },
      {
        id: 'FLD-OFR-06', page: 'PG-OFR', name: 'start_date', type: 'text', req: 1,
        format: 'YYYY-MM-DD Date', rules: 'Standard ISO 8601 calendar date',
        behavior: 'Beginning calendar date from 00:00:00 when the offer becomes effective.',
        regex: '^\\d{4}-\\d{2}-\\d{2}$', example: '2026-10-01',
        computed: 0, formula: null, deps: null,
        purpose: 'Starting validity timestamp for automatic campaign activation.'
      },
      {
        id: 'FLD-OFR-07', page: 'PG-OFR', name: 'end_date', type: 'text', req: 1,
        format: 'YYYY-MM-DD Date', rules: 'Standard ISO 8601 calendar date >= start_date',
        behavior: 'Cut-off expiration calendar date at 23:59:59 after which discount rule ceases.',
        regex: '^\\d{4}-\\d{2}-\\d{2}$', example: '2026-11-15',
        computed: 0, formula: null, deps: null,
        purpose: 'Expiration cutoff protecting business margins from stale discount claims.'
      },

      // --- Update standards for the 4 existing masters: PG-BNK, PG-SIZ, PG-EXC, PG-PAY ---
      {
        id: 'FLD-BNK-01', page: 'PG-BNK', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '72ed09cb-9b99-48f1-8908-f3889ae95163',
        computed: 0, formula: null, deps: null,
        purpose: 'Unique identifier for corporate commercial banking ledger account.'
      },
      {
        id: 'FLD-BNK-02', page: 'PG-BNK', name: 'bank_name', type: 'text', req: 1,
        format: 'Commercial Bank Name', rules: '3 to 100 characters alphabetic & spaces',
        behavior: 'Scheduled commercial banking institution name recognized by Reserve Bank of India.',
        regex: '^[A-Za-z0-9 .\'-]{3,100}$', example: 'HDFC Bank',
        computed: 0, formula: null, deps: null,
        purpose: 'Bank display name shown during checkout settlement and invoice deposit receipts.'
      },
      {
        id: 'FLD-BNK-03', page: 'PG-BNK', name: 'account_number', type: 'text', req: 1,
        format: '9 to 18 Digits Numeric', rules: 'Strictly numeric digits [0-9], length 9 to 18 characters, unique',
        behavior: 'Standard Indian commercial bank account number per issuing CBS.',
        regex: '^\\d{9,18}$', example: '50200012345678',
        computed: 0, formula: null, deps: null,
        purpose: 'Core accounting account number for electronic fund transfers (NEFT/RTGS) and statement reconciliation.'
      },
      {
        id: 'FLD-BNK-04', page: 'PG-BNK', name: 'ifsc_code', type: 'text', req: 1,
        format: 'XXXX0YYYYYY', rules: 'Exactly 11 characters, Alphanumeric (4 bank code + constant 0 + 6 branch code)',
        behavior: 'Indian Financial System Code: First 4 characters bank letters, 5th character strictly 0, last 6 branch alphanumeric.',
        regex: '^[A-Z]{4}0[A-Z0-9]{6}$', example: 'HDFC0001234',
        computed: 0, formula: null, deps: null,
        purpose: 'Routing code mandated by RBI for clearing inter-bank payments and direct transfers.'
      },
      {
        id: 'FLD-BNK-05', page: 'PG-BNK', name: 'branch_name', type: 'text', req: 0,
        format: 'Branch Locality Name', rules: 'Length 2-100 characters',
        behavior: 'Local municipality or neighborhood of the bank branch.',
        regex: '^[A-Za-z0-9 ,.-]{2,100}$', example: 'Anna Nagar Branch',
        computed: 0, formula: null, deps: null,
        purpose: 'Physical branch locality for cheque clearance and localized banking ops.'
      },
      {
        id: 'FLD-BNK-06', page: 'PG-BNK', name: 'upi_id', type: 'text', req: 0,
        format: 'username@bankhandle', rules: 'Alphanumeric username, single @ delimiter, bank PSP handle',
        behavior: 'Virtual Payment Address (VPA) for UPI transactions. Structure: [user]@[psp].',
        regex: '^[a-zA-Z0-9.\\-_]{2,256}@[a-zA-Z]{2,64}$', example: 'walldec.merchant@okaxis',
        computed: 0, formula: null, deps: null,
        purpose: 'UPI endpoint for dynamic QR code generation on retail invoices.'
      },
      {
        id: 'FLD-BNK-07', page: 'PG-BNK', name: 'is_default', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1, at most one active record is true',
        behavior: 'Atomically elects the primary receipt account printed on all consumer invoices.',
        regex: '^[01]$', example: '1',
        computed: 0, formula: null, deps: null,
        purpose: 'Specifies the default merchant account used for instant checkout payments.'
      },
      {
        id: 'FLD-BNK-08', page: 'PG-BNK', name: 'is_active', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1, default 1',
        behavior: 'Operating availability flag guarding ledger history.',
        regex: '^[01]$', example: '1',
        computed: 0, formula: null, deps: null,
        purpose: 'Controls active selection while preserving historical ledger transactions.'
      },

      // Size Master fields
      {
        id: 'FLD-SIZ-01', page: 'PG-SIZ', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: 'cd7fe8e6-61d0-40c2-8ab7-a11533df31da',
        computed: 0, formula: null, deps: null,
        purpose: 'Unique identifier for dimensional sheet specifications.'
      },
      {
        id: 'FLD-SIZ-02', page: 'PG-SIZ', name: 'width_ft', type: 'number', req: 1,
        format: 'Positive Decimal (Feet)', rules: 'Positive numeric decimal > 0.00',
        behavior: 'Horizontal span measurement of sheet in linear feet.',
        regex: '^\\d+(\\.\\d{1,3})?$', example: '2.00',
        computed: 0, formula: null, deps: null,
        purpose: 'Width dimension utilized in calculating square foot coverage.'
      },
      {
        id: 'FLD-SIZ-03', page: 'PG-SIZ', name: 'height_ft', type: 'number', req: 1,
        format: 'Positive Decimal (Feet)', rules: 'Positive numeric decimal > 0.00',
        behavior: 'Vertical height measurement of sheet in linear feet.',
        regex: '^\\d+(\\.\\d{1,3})?$', example: '8.00',
        computed: 0, formula: null, deps: null,
        purpose: 'Height dimension utilized in calculating square foot coverage.'
      },
      {
        id: 'FLD-SIZ-04', page: 'PG-SIZ', name: 'thickness_mm', type: 'number', req: 1,
        format: 'Positive Decimal (Millimeters)', rules: 'Positive numeric decimal >= 0.00',
        behavior: 'Material gauge thickness in millimeters.',
        regex: '^\\d+(\\.\\d{1,2})?$', example: '12.00',
        computed: 0, formula: null, deps: null,
        purpose: 'Material thickness specification required for architectural cutting.'
      },
      {
        id: 'FLD-SIZ-05', page: 'PG-SIZ', name: 'is_deleted', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1, default 0',
        behavior: 'Soft deletion indicator preserving billing history.',
        regex: '^[01]$', example: '0',
        computed: 0, formula: null, deps: null,
        purpose: 'Soft deletion flag preserving historical bills and inventory batches.'
      },
      {
        id: 'FLD-SIZ-06', page: 'PG-SIZ', name: 'total_sqft', type: 'number', req: 1,
        format: 'Positive Decimal (Square Feet)', rules: 'Calculated positive decimal: width_ft * height_ft',
        behavior: 'Derived square foot surface area per panel: width_ft * height_ft.',
        regex: '^\\d+(\\.\\d{1,2})?$', example: '16.00',
        computed: 1, formula: 'width_ft * height_ft', deps: 'width_ft, height_ft',
        purpose: 'Total surface area per panel used for rate calculation and billing.'
      },

      // Expense Category fields
      {
        id: 'FLD-EXC-01', page: 'PG-EXC', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '6537c7c0-5cbd-4d13-bb39-c81460655288',
        computed: 0, formula: null, deps: null,
        purpose: 'Primary key for operational expense taxonomy.'
      },
      {
        id: 'FLD-EXC-02', page: 'PG-EXC', name: 'category_name', type: 'text', req: 1,
        format: 'Case-Insensitive Alphanumeric Title', rules: 'Length 2-100 characters, unique non-empty string',
        behavior: 'Standardized operational expenditure taxonomy head (e.g. Freight & Logistics, Electricity).',
        regex: '^[A-Za-z0-9 &/-]{2,100}$', example: 'Freight & Cartage',
        computed: 0, formula: null, deps: null,
        purpose: 'Expenditure classification head linked to indirect expense accounting ledgers.'
      },
      {
        id: 'FLD-EXC-03', page: 'PG-EXC', name: 'is_active', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1, default 1',
        behavior: 'Active expense category status protecting historical vouchers.',
        regex: '^[01]$', example: '1',
        computed: 0, formula: null, deps: null,
        purpose: 'Soft deactivation flag safeguarding historical expense ledger entries.'
      },

      // Payment Mode fields
      {
        id: 'FLD-PAY-01', page: 'PG-PAY', name: 'uid', type: 'uuid', req: 1,
        format: '8-4-4-4-12 hex string', rules: 'Exactly 36 characters, lowercase hexadecimal and hyphens',
        behavior: 'RFC4122 v4 Universally Unique Identifier.',
        regex: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$', example: '0d0310fa-8b45-4c81-a628-00412cd04fb1',
        computed: 0, formula: null, deps: null,
        purpose: 'Primary key for payment settlement channels.'
      },
      {
        id: 'FLD-PAY-02', page: 'PG-PAY', name: 'mode_name', type: 'text', req: 1,
        format: 'Tender Title', rules: 'Length 2-50 characters unique non-empty string',
        behavior: 'Settlement channel identifier (Cash, UPI, Card, NEFT, Cheque).',
        regex: '^[A-Za-z0-9 /_-]{2,50}$', example: 'UPI / QR Code',
        computed: 0, formula: null, deps: null,
        purpose: 'Tender title chosen during checkout receipting.'
      },
      {
        id: 'FLD-PAY-03', page: 'PG-PAY', name: 'is_active', type: 'boolean', req: 1,
        format: 'Binary Flag (0 or 1)', rules: 'Strictly 0 or 1, default 1',
        behavior: 'Active status indicator for counter billing.',
        regex: '^[01]$', example: '1',
        computed: 0, formula: null, deps: null,
        purpose: 'Controls active availability at POS cash counter.'
      }
    ];

    for (const f of fields) {
      await conn.query(`
        INSERT INTO page_fields (
          field_id, page_code, field_name, data_type, is_mandatory, validation_rule,
          format_pattern, character_rules, structural_behavior, regex_pattern, example_value,
          is_computed, computation_formula, dependent_fields, business_purpose, source_of_truth, approval_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'System / Schema', 'PENDING_APPROVAL')
        ON DUPLICATE KEY UPDATE
          field_name = VALUES(field_name),
          data_type = VALUES(data_type),
          is_mandatory = VALUES(is_mandatory),
          format_pattern = VALUES(format_pattern),
          character_rules = VALUES(character_rules),
          structural_behavior = VALUES(structural_behavior),
          regex_pattern = VALUES(regex_pattern),
          example_value = VALUES(example_value),
          is_computed = VALUES(is_computed),
          computation_formula = VALUES(computation_formula),
          dependent_fields = VALUES(dependent_fields),
          business_purpose = VALUES(business_purpose)
      `, [
        f.id, f.page, f.name, f.type, f.req, f.rules,
        f.format, f.rules, f.behavior, f.regex, f.example,
        f.computed, f.formula, f.deps, f.purpose
      ]);
    }

    // 4. Business Rules for All 14 Masters
    console.log('4. Upserting Business Rules for All Masters...');
    const rules = [
      // Company Master
      ['BR-CMP-001', 'PG-CMP', 'Only exactly ONE active Company Master registration record can exist in the system at any time.', 'DOCUMENTED'],
      ['BR-CMP-002', 'PG-CMP', 'If is_gst_registered is enabled, valid 15-character GSTIN matching Indian state code must be provided.', 'DOCUMENTED'],
      ['BR-CMP-003', 'PG-CMP', 'Combined IGST percentage must strictly equal the arithmetic sum of CGST and SGST percentages.', 'DOCUMENTED'],
      ['BR-CMP-004', 'PG-CMP', 'Company master record cannot be deleted once bills or receipts have been issued.', 'DOCUMENTED'],

      // Employee Master
      ['BR-EMP-001', 'PG-EMP', 'Employee code must be unique across all active and inactive personnel records.', 'DOCUMENTED'],
      ['BR-EMP-002', 'PG-EMP', 'Mobile number must be a valid 10-digit Indian number and unique per employee.', 'DOCUMENTED'],
      ['BR-EMP-003', 'PG-EMP', 'Super Admin employee accounts cannot be deleted to prevent enterprise lockout.', 'DOCUMENTED'],
      ['BR-EMP-004', 'PG-EMP', 'Deactivating an employee immediately revokes active JWT session tokens.', 'ASSUMED'],

      // Role Master
      ['BR-ROL-001', 'PG-ROL', 'Role names must be unique across the organization.', 'DOCUMENTED'],
      ['BR-ROL-002', 'PG-ROL', 'System default roles (is_system = 1) such as SUPER_ADMIN cannot be renamed or deleted.', 'DOCUMENTED'],
      ['BR-ROL-003', 'PG-ROL', 'A role cannot be deleted if active employees are currently assigned to it.', 'DOCUMENTED'],

      // Screen Rights Master
      ['BR-SCR-001', 'PG-SCR', 'SUPER_ADMIN role automatically retains unrestricted access across all system screens.', 'DOCUMENTED'],
      ['BR-SCR-002', 'PG-SCR', 'Revoking screen_access automatically revokes view, edit, delete, and print actions for that screen.', 'DOCUMENTED'],
      ['BR-SCR-003', 'PG-SCR', 'Date change authority (can_date_change) must require explicit admin approval to prevent audit distortion.', 'DOCUMENTED'],

      // Dealer Master
      ['BR-DLR-001', 'PG-DLR', 'Dealer code must be unique and strictly 5 characters long.', 'DOCUMENTED'],
      ['BR-DLR-002', 'PG-DLR', 'Dealer name must be unique and contain only alphabets without spaces.', 'DOCUMENTED'],
      ['BR-DLR-003', 'PG-DLR', 'Dealers with existing stock inward batches or accounts payable ledger balances cannot be hard-deleted.', 'DOCUMENTED'],

      // Customer Master
      ['BR-CUS-001', 'PG-CUS', 'Customer mobile number must be unique across all registered customers.', 'DOCUMENTED'],
      ['BR-CUS-002', 'PG-CUS', 'Customer records with outstanding credit receivables cannot be deleted.', 'DOCUMENTED'],
      ['BR-CUS-003', 'PG-CUS', 'Customer name must be provided on all sales invoices exceeding statutory cash limits.', 'DOCUMENTED'],

      // Rate Master
      ['BR-RAT-001', 'PG-RAT', 'Selling rate cannot be lower than the purchase rate to protect against negative gross margin sales.', 'DOCUMENTED'],
      ['BR-RAT-002', 'PG-RAT', 'Selling rate cannot exceed Maximum Retail Price (MRP) per the Legal Metrology Act.', 'DOCUMENTED'],
      ['BR-RAT-003', 'PG-RAT', 'The combination of product_name_uid, design_name_uid, and size_uid must be unique.', 'DOCUMENTED'],

      // Product Name Master
      ['BR-PRD-001', 'PG-PRD', 'Product name must be unique across all active catalog products.', 'DOCUMENTED'],
      ['BR-PRD-002', 'PG-PRD', 'A product cannot be deleted if active designs or inventory stock items reference it.', 'DOCUMENTED'],
      ['BR-PRD-003', 'PG-PRD', 'HSN code must follow the standard 4 to 8 digit Indian tax tariff syntax.', 'DOCUMENTED'],

      // Design Name Master
      ['BR-DSG-001', 'PG-DSG', 'Design name must be unique within the same parent product category.', 'DOCUMENTED'],
      ['BR-DSG-002', 'PG-DSG', 'A design cannot be deactivated if current warehouse stock on hand is greater than zero.', 'ASSUMED'],
      ['BR-DSG-003', 'PG-DSG', 'Parent product reference (product_name_uid) is mandatory and cannot be null.', 'DOCUMENTED'],

      // Offers & Promotions Master
      ['BR-OFR-001', 'PG-OFR', 'Promotion end_date must be greater than or equal to start_date.', 'DOCUMENTED'],
      ['BR-OFR-002', 'PG-OFR', 'Percentage discount value must be between 0.01% and 100.00%.', 'DOCUMENTED'],
      ['BR-OFR-003', 'PG-OFR', 'Minimum order quantity threshold must be at least 1 sheet.', 'DOCUMENTED']
    ];

    for (const [id, page, desc, ev] of rules) {
      await conn.query(`
        INSERT INTO business_rules (rule_id, page_code, rule_description, evidence_type, version, status, validated_by, effective_date)
        VALUES (?, ?, ?, ?, 1, 'VALIDATED', 'Lead Architect', '2026-01-01')
        ON DUPLICATE KEY UPDATE rule_description = VALUES(rule_description), evidence_type = VALUES(evidence_type)
      `, [id, page, desc, ev]);
    }

    // 5. Page Relationships
    console.log('5. Upserting Page Relationships...');
    const relationships = [
      ['REL-004', 'PG-DSG', 'PG-PRD', 'N:1', 'Design patterns belong to parent Product Name category'],
      ['REL-005', 'PG-RAT', 'PG-PRD', 'N:1', 'Rate Master specifies pricing per Product Category'],
      ['REL-006', 'PG-RAT', 'PG-DSG', 'N:1', 'Rate Master specifies pricing per Design Finish'],
      ['REL-007', 'PG-RAT', 'PG-SIZ', 'N:1', 'Rate Master specifies pricing per Sheet Size'],
      ['REL-008', 'PG-SCR', 'PG-ROL', 'N:1', 'Screen Rights assign access permissions per Role'],
      ['REL-009', 'PG-EMP', 'PG-ROL', 'N:1', 'Employees are assigned an organizational security Role'],
      ['REL-010', 'PG-DLR', 'PG-SIZ', 'N:N', 'Dealers supply sheets across various Size specifications'],
      ['REL-011', 'PG-CUS', 'PG-PAY', '1:N', 'Customers pay through various Payment Modes'],
      ['REL-012', 'PG-OFR', 'PG-PRD', 'N:M', 'Offers apply to specific or all Product Categories']
    ];

    for (const [id, from, to, type, desc] of relationships) {
      await conn.query(`
        INSERT INTO page_relationships (relationship_id, from_page_code, to_page_code, relationship_type, description)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE description = VALUES(description), relationship_type = VALUES(relationship_type)
      `, [id, from, to, type, desc]);
    }

    // 6. Flows for All Masters
    console.log('6. Upserting System User Flows...');
    const flows = [
      // Company
      { id: 'FLW-CMP-01', page: 'PG-CMP', name: 'Update Company Registration', trigger: 'Admin submits form', desc: 'Validates company details, GSTIN syntax, and tax percentages, persisting corporate identity.', ai: 'Validates statutory credentials and updates the singleton enterprise registration.' },
      // Employee
      { id: 'FLW-EMP-01', page: 'PG-EMP', name: 'Create Employee', trigger: 'Admin submits form', desc: 'Validates employee code, unique mobile, and creates staff login record.', ai: 'Creates new staff profile with unique code and contact details.' },
      { id: 'FLW-EMP-02', page: 'PG-EMP', name: 'Update Employee', trigger: 'Admin edits staff', desc: 'Updates role designation, contact info, or password hash.', ai: 'Updates staff profile metadata and role designation.' },
      { id: 'FLW-EMP-03', page: 'PG-EMP', name: 'Deactivate Employee', trigger: 'Admin deletes staff', desc: 'Deactivates employee account, terminating active sessions.', ai: 'Soft-deletes employee, revoking session access.' },
      // Role
      { id: 'FLW-ROL-01', page: 'PG-ROL', name: 'Create Role', trigger: 'Admin creates role', desc: 'Enforces unique role name and registers new security persona.', ai: 'Registers new organizational authorization role.' },
      { id: 'FLW-ROL-02', page: 'PG-ROL', name: 'Deactivate Role', trigger: 'Admin deletes role', desc: 'Guards system roles and soft-deletes custom roles.', ai: 'Guards system default roles and deactivates custom roles.' },
      // Screen Rights
      { id: 'FLW-SCR-01', page: 'PG-SCR', name: 'Update Screen Permission', trigger: 'Admin toggles right', desc: 'Atomically updates view, edit, delete, or date-change permission for a role.', ai: 'Updates granular access flag for a specific role and screen.' },
      // Dealer
      { id: 'FLW-DLR-01', page: 'PG-DLR', name: 'Create Dealer', trigger: 'User submits modal', desc: 'Validates 5-character dealer code, mobile number, and unique alphabetic name.', ai: 'Registers verified raw material supplier profile.' },
      { id: 'FLW-DLR-02', page: 'PG-DLR', name: 'Update Dealer', trigger: 'User edits dealer', desc: 'Updates dealer contact details, address, or GSTIN.', ai: 'Updates vendor contact info and tax registration.' },
      { id: 'FLW-DLR-03', page: 'PG-DLR', name: 'Deactivate Dealer', trigger: 'User deletes dealer', desc: 'Soft-deletes dealer, preserving historical purchase inwards and AP balances.', ai: 'Soft-deletes dealer, preserving historical purchase audit trails.' },
      // Customer
      { id: 'FLW-CUS-01', page: 'PG-CUS', name: 'Create Customer', trigger: 'POS / User submits', desc: 'Validates 10-digit mobile number uniqueness and creates customer record.', ai: 'Registers customer profile with unique mobile contact.' },
      { id: 'FLW-CUS-02', page: 'PG-CUS', name: 'Update Customer', trigger: 'User edits customer', desc: 'Updates address, email, or shipping location.', ai: 'Updates customer profile and shipping address.' },
      // Rate Master
      { id: 'FLW-RAT-01', page: 'PG-RAT', name: 'Set Variant Rates', trigger: 'Admin submits rates', desc: 'Validates purchase rate <= selling rate <= MRP, calculating profit margin.', ai: 'Configures purchase cost, selling price, and calculates profit margin.' },
      // Product Name
      { id: 'FLW-PRD-01', page: 'PG-PRD', name: 'Create Product', trigger: 'User submits form', desc: 'Validates unique product title, HSN code, and creates active product category.', ai: 'Creates new decorative surface product line with statutory HSN.' },
      { id: 'FLW-PRD-02', page: 'PG-PRD', name: 'Update Product', trigger: 'User edits product', desc: 'Updates product title, code prefix, or HSN code.', ai: 'Updates product category metadata and code.' },
      // Design Name
      { id: 'FLW-DSG-01', page: 'PG-DSG', name: 'Create Design Pattern', trigger: 'User submits modal', desc: 'Validates pattern uniqueness under product family and saves texture.', ai: 'Registers aesthetic finish pattern under parent product family.' },
      { id: 'FLW-DSG-02', page: 'PG-DSG', name: 'Update Design Pattern', trigger: 'User edits design', desc: 'Updates pattern title, catalog swatch code, or color tone.', ai: 'Updates design pattern finish and catalog swatch code.' },
      // Offers
      { id: 'FLW-OFR-01', page: 'PG-OFR', name: 'Create Promotional Offer', trigger: 'Admin creates offer', desc: 'Validates date range, discount parameters, and creates promotional campaign.', ai: 'Launches marketing incentive campaign with validity dates and discount tiers.' },
      { id: 'FLW-OFR-02', page: 'PG-OFR', name: 'Toggle Offer Status', trigger: 'Admin toggles active', desc: 'Enables or pauses promotional offer discount calculation.', ai: 'Toggles promotional campaign live status in catalog and checkout.' }
    ];

    for (const fl of flows) {
      await conn.query(`
        INSERT INTO flows (flow_id, flow_name, page_code, trigger_type, description, ai_description, status, approval_status)
        VALUES (?, ?, ?, ?, ?, ?, 'LIVE', 'PENDING_APPROVAL')
        ON DUPLICATE KEY UPDATE 
          flow_name = VALUES(flow_name),
          page_code = VALUES(page_code),
          trigger_type = VALUES(trigger_type),
          description = VALUES(description),
          ai_description = VALUES(ai_description)
      `, [fl.id, fl.name, fl.page, fl.trigger, fl.desc, fl.ai]);
    }

    // 7. Role Permissions for All 14 Masters
    console.log('7. Upserting Role Permissions (RBAC Matrix)...');
    const rolePerms = [
      // Company Master
      ['PRM-CMP-01', 'PG-CMP', 'SUPER_ADMIN', 1, 1, 1, 0, 1, 'Cannot delete company entity', 'Full corporate administration'],
      ['PRM-CMP-02', 'PG-CMP', 'FINANCE_MANAGER', 1, 0, 1, 0, 0, 'Cannot edit company registration name or GSTIN', 'View and edit tax percentages and email settings'],
      ['PRM-CMP-03', 'PG-CMP', 'SALES_EXECUTIVE', 1, 0, 0, 0, 0, 'Read-only view for invoice header details', 'Display company address on quotes'],

      // Employee Master
      ['PRM-EMP-01', 'PG-EMP', 'SUPER_ADMIN', 1, 1, 1, 1, 1, null, 'Unrestricted staff management'],
      ['PRM-EMP-02', 'PG-EMP', 'HR_MANAGER', 1, 1, 1, 0, 1, 'Cannot modify Super Admin accounts', 'Manages staff profiles and designations'],
      ['PRM-EMP-03', 'PG-EMP', 'SALES_EXECUTIVE', 0, 0, 0, 0, 0, 'Restricted to own profile view', 'No staff directory access'],

      // Role Master
      ['PRM-ROL-01', 'PG-ROL', 'SUPER_ADMIN', 1, 1, 1, 1, 1, null, 'Full role governance'],
      ['PRM-ROL-02', 'PG-ROL', 'FINANCE_MANAGER', 1, 0, 0, 0, 0, 'Read-only role list', 'View role directory'],

      // Screen Rights Master
      ['PRM-SCR-01', 'PG-SCR', 'SUPER_ADMIN', 1, 1, 1, 1, 1, null, 'Complete security entitlements matrix authority'],
      ['PRM-SCR-02', 'PG-SCR', 'FINANCE_MANAGER', 0, 0, 0, 0, 0, 'Restricted from permission modifications', 'No access'],

      // Dealer Master
      ['PRM-DLR-01', 'PG-DLR', 'SUPER_ADMIN', 1, 1, 1, 1, 1, null, 'Complete supplier master governance'],
      ['PRM-DLR-02', 'PG-DLR', 'INVENTORY_HEAD', 1, 1, 1, 0, 1, 'Cannot hard-delete active dealers', 'Manages vendor directory and codes'],
      ['PRM-DLR-03', 'PG-DLR', 'SALES_EXECUTIVE', 1, 0, 0, 0, 0, 'Read-only vendor list', 'Queries inward stock origins'],

      // Customer Master
      ['PRM-CUS-01', 'PG-CUS', 'SUPER_ADMIN', 1, 1, 1, 1, 1, null, 'Full customer directory governance'],
      ['PRM-CUS-02', 'PG-CUS', 'SALES_EXECUTIVE', 1, 1, 1, 0, 0, 'Cannot delete customer accounts', 'Registers clients during sales checkout'],
      ['PRM-CUS-03', 'PG-CUS', 'CASHIER', 1, 1, 0, 0, 0, 'Read-only customer lookup with new customer add right', 'Counter checkout client search'],

      // Rate Master
      ['PRM-RAT-01', 'PG-RAT', 'SUPER_ADMIN', 1, 1, 1, 1, 1, null, 'Complete commercial pricing authority'],
      ['PRM-RAT-02', 'PG-RAT', 'FINANCE_MANAGER', 1, 1, 1, 0, 1, 'Cannot set selling rate below purchase cost', 'Calibrates price tiers and margins'],
      ['PRM-RAT-03', 'PG-RAT', 'SALES_EXECUTIVE', 1, 0, 0, 0, 0, 'Read-only selling rates and MRP view', 'POS price checks'],

      // Product Name Master
      ['PRM-PRD-01', 'PG-PRD', 'SUPER_ADMIN', 1, 1, 1, 1, 1, null, 'Full product category authority'],
      ['PRM-PRD-02', 'PG-PRD', 'CATALOG_MANAGER', 1, 1, 1, 0, 1, 'Cannot delete products with active designs', 'Maintains surface product lines'],
      ['PRM-PRD-03', 'PG-PRD', 'SALES_EXECUTIVE', 1, 0, 0, 0, 0, 'Read-only product catalog view', 'Catalog presentation'],

      // Design Name Master
      ['PRM-DSG-01', 'PG-DSG', 'SUPER_ADMIN', 1, 1, 1, 1, 1, null, 'Full design pattern authority'],
      ['PRM-DSG-02', 'PG-DSG', 'CATALOG_MANAGER', 1, 1, 1, 0, 1, 'Cannot delete patterns with stock on hand', 'Uploads and manages pattern textures'],
      ['PRM-DSG-03', 'PG-DSG', 'SALES_EXECUTIVE', 1, 0, 0, 0, 0, 'Read-only design pattern view', 'Showroom design consultation'],

      // Offers Master
      ['PRM-OFR-01', 'PG-OFR', 'SUPER_ADMIN', 1, 1, 1, 1, 1, null, 'Full promotional campaign authority'],
      ['PRM-OFR-02', 'PG-OFR', 'MARKETING_MANAGER', 1, 1, 1, 0, 1, 'Cannot exceed 50% discount without Super Admin approval', 'Creates festive discount campaigns'],
      ['PRM-OFR-03', 'PG-OFR', 'SALES_EXECUTIVE', 1, 0, 0, 0, 0, 'Read-only active campaign list', 'Applies approved promo codes at counter']
    ];

    for (const [id, page, role, v, c, u, d, a, restr, notes] of rolePerms) {
      await conn.query(`
        INSERT INTO page_role_permissions (
          perm_id, page_code, role_name, can_view, can_create, can_update, can_delete, can_approve,
          field_restrictions, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          can_view = VALUES(can_view),
          can_create = VALUES(can_create),
          can_update = VALUES(can_update),
          can_delete = VALUES(can_delete),
          can_approve = VALUES(can_approve),
          field_restrictions = VALUES(field_restrictions),
          notes = VALUES(notes)
      `, [id, page, role, v, c, u, d, a, restr, notes]);
    }

    // 8. Test Cases for Flows
    console.log('8. Upserting Flow Test Cases...');
    const testCases = [
      // Company
      ['TC-CMP-01', 'FLW-CMP-01', 'PG-CMP', 'Update company with valid GSTIN and tax rates', 'POSITIVE', 'Admin enters valid 15-char GSTIN, 9% CGST, 9% SGST', 'Successfully saves; IGST auto-computed as 18%'],
      ['TC-CMP-02', 'FLW-CMP-01', 'PG-CMP', 'Reject invalid GSTIN format (BR-CMP-002)', 'NEGATIVE', 'Admin enters malformed GSTIN (e.g. 12345)', 'HTTP 400 Bad Request: Invalid GSTIN format'],
      // Dealer
      ['TC-DLR-01', 'FLW-DLR-01', 'PG-DLR', 'Register dealer with valid 5-char code and name', 'POSITIVE', 'User inputs code DLR01, name RoyalDecor, 10-digit mobile', 'HTTP 201 Created with generated UUID'],
      ['TC-DLR-02', 'FLW-DLR-01', 'PG-DLR', 'Reject dealer code exceeding 5 characters (BR-DLR-001)', 'NEGATIVE', 'User enters dealer_code = DLR0001', 'HTTP 400 Bad Request: Dealer code must be exactly 5 characters'],
      ['TC-DLR-03', 'FLW-DLR-01', 'PG-DLR', 'Reject dealer name with spaces (BR-DLR-002)', 'NEGATIVE', 'User enters dealer_name = Royal Decor', 'HTTP 400 Bad Request: Dealer name must be alphabets only, no spaces'],
      // Customer
      ['TC-CUS-01', 'FLW-CUS-01', 'PG-CUS', 'Register customer with valid 10-digit mobile', 'POSITIVE', 'User enters customer name and 10-digit mobile starting with 9', 'HTTP 201 Created and customer saved'],
      ['TC-CUS-02', 'FLW-CUS-01', 'PG-CUS', 'Reject duplicate customer mobile number (BR-CUS-001)', 'NEGATIVE', 'User enters mobile number already present in database', 'HTTP 409 Conflict: Mobile number already in use'],
      // Rate Master
      ['TC-RAT-01', 'FLW-RAT-01', 'PG-RAT', 'Set valid rates where purchase <= selling <= MRP', 'POSITIVE', 'purchase=500, selling=700, mrp=900', 'Rates saved; profit margin calculated as 40.00%'],
      ['TC-RAT-02', 'FLW-RAT-01', 'PG-RAT', 'Reject selling rate lower than purchase rate (BR-RAT-001)', 'NEGATIVE', 'User inputs selling=400 while purchase=500', 'HTTP 400 Bad Request: Selling rate cannot be below purchase cost'],
      // Product
      ['TC-PRD-01', 'FLW-PRD-01', 'PG-PRD', 'Create product category with valid HSN', 'POSITIVE', 'User inputs product_name="Acrylic Fluted Panel", hsn="392099"', 'HTTP 201 Created and active product saved'],
      ['TC-PRD-02', 'FLW-PRD-01', 'PG-PRD', 'Reject duplicate product category title (BR-PRD-001)', 'NEGATIVE', 'User enters already registered product title', 'HTTP 409 Conflict: Product name already exists'],
      // Offers
      ['TC-OFR-01', 'FLW-OFR-01', 'PG-OFR', 'Create valid percentage discount promotion', 'POSITIVE', 'User enters valid dates, 15% discount, min_qty=5', 'HTTP 201 Created with promotional badge'],
      ['TC-OFR-02', 'FLW-OFR-01', 'PG-OFR', 'Reject promotion where end_date is before start_date (BR-OFR-001)', 'NEGATIVE', 'start_date=2026-11-01, end_date=2026-10-15', 'HTTP 400 Bad Request: End date cannot precede start date']
    ];

    for (const [id, fl, pg, title, type, scen, exp] of testCases) {
      await conn.query(`
        INSERT INTO flow_test_cases (test_id, flow_id, page_code, test_title, test_type, test_scenario, expected_result, approval_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING_APPROVAL')
        ON DUPLICATE KEY UPDATE
          test_title = VALUES(test_title),
          test_type = VALUES(test_type),
          test_scenario = VALUES(test_scenario),
          expected_result = VALUES(expected_result)
      `, [id, fl, pg, title, type, scen, exp]);
    }

    // 9. Bug Knowledge for Edge Cases
    console.log('9. Upserting Bug Knowledge Records...');
    const bugs = [
      {
        id: 'BUG-CMP-001', page: 'PG-CMP', flow: 'FLW-CMP-01', rule: 'BR-CMP-003',
        prob: 'COMPUTED_FIELD_DESYNC', sol: 'API_INPUT_VALIDATION_REGEX', solid: 'SOL-001',
        title: 'Company Master does not automatically synchronize IGST percentage when CGST/SGST change',
        cause: 'Frontend permitted manual editing of IGST without enforcing formula IGST = CGST + SGST.',
        impact: 'Out-of-state invoices generated with mismatched statutory tax totals.',
        status: 'SOLVED'
      },
      {
        id: 'BUG-DLR-001', page: 'PG-DLR', flow: 'FLW-DLR-01', rule: 'BR-DLR-002',
        prob: 'SYNTAX_VALIDATION_GAP', sol: 'API_INPUT_VALIDATION_REGEX', solid: 'SOL-001',
        title: 'Dealer Master accepts whitespace in dealer name leading to invoice search fragmentation',
        cause: 'Controller relied on client-side regex without backend isAlphaNoSpace guard.',
        impact: 'Duplicate dealer variants created with varying space counts.',
        status: 'SOLVED'
      },
      {
        id: 'BUG-RAT-001', page: 'PG-RAT', flow: 'FLW-RAT-01', rule: 'BR-RAT-001',
        prob: 'DATA_DUPLICATE_COLLISION', sol: 'COMPOSITE_INDEX_PRE_CHECK', solid: 'SOL-003',
        title: 'Rate Master allows entering selling prices below purchase cost on variant edits',
        cause: 'Update endpoint lacked validation comparing selling_rate against current purchase_rate.',
        impact: 'Risk of cashiers inadvertently selling inventory at negative gross margin.',
        status: 'UNSOLVED'
      },
      {
        id: 'BUG-OFR-001', page: 'PG-OFR', flow: 'FLW-OFR-01', rule: 'BR-OFR-001',
        prob: 'SYNTAX_VALIDATION_GAP', sol: 'API_INPUT_VALIDATION_REGEX', solid: 'SOL-001',
        title: 'Offer Master permits inverted calendar date ranges where end_date precedes start_date',
        cause: 'HTML date picker allowed selection of past dates without server boundary comparison.',
        impact: 'Expired promotional rules remained permanently active in customer catalog.',
        status: 'UNSOLVED'
      }
    ];

    for (const b of bugs) {
      await conn.query(`
        INSERT INTO bug_knowledge (
          bug_id, page_code, flow_id, rule_id, problem_type, solution_type, solution_id,
          title, root_cause, business_impact, severity, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'HIGH', ?)
        ON DUPLICATE KEY UPDATE
          title = VALUES(title),
          root_cause = VALUES(root_cause),
          business_impact = VALUES(business_impact),
          status = VALUES(status)
      `, [b.id, b.page, b.flow, b.rule, b.prob, b.sol, b.solid, b.title, b.cause, b.impact, b.status]);
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('=== ALL 14 ERP MASTERS SUCCESSFULLY SEEDED INTO SOFTWARE AI BRAIN ===');
  } catch (err) {
    console.error('Migration failed:', err);
    throw err;
  } finally {
    conn.release();
    process.exit(0);
  }
}

seedAllMastersBrain().catch(() => process.exit(1));
