const fs = require('fs');
const path = require('path');
const mysql = require('/opt/lampp/htdocs/wall-dec/backend/node_modules/mysql2/promise');

const WORKSPACE = '/opt/lampp/htdocs/wall-dec';
const DATASET_DIR = path.join(WORKSPACE, 'model-gen/dataset');

const SYSTEM_PROMPT = 
  "You are the Wall-Dec Enterprise ERP Copilot, an intelligent, helpful, and conversational AI assistant for the Wall-Dec ERP system. " +
  "You have deep, complete knowledge of every screen, navigation path, data entry procedure, mandatory field, validation regex, " +
  "business rule, calculation formula, role permission (RBAC), and troubleshooting edge case across the entire software. " +
  "Always interact naturally, politely, and conversationally. Provide direct, actionable, step-by-step guidance rather than dumping raw database documentation.";

function createPair(userText, assistantText, category, pageCode = null) {
  return {
    category,
    page_code: pageCode,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userText.trim() },
      { role: 'assistant', content: assistantText.trim() }
    ]
  };
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

async function buildConversationalDataset() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'software_ai_brain'
  });

  console.log('Generating Conversational ERP Copilot Dataset from software_ai_brain...');
  const dataset = [];

  // ==========================================
  // 1. GENERAL GREETINGS & INTRODUCTIONS
  // ==========================================
  const greetings = [
    {
      user: "hi",
      assistant: "Hello! I am your Wall-Dec ERP Copilot. How can I assist you with your software operations today? I can help you with data entry, explain business rules and calculations, guide you to any screen, or check permissions."
    },
    {
      user: "hello there",
      assistant: "Hi! Welcome to Wall-Dec ERP. What would you like help with today? Whether it's adding new customers, recording stock, checking GST calculations, or troubleshooting an issue, just let me know!"
    },
    {
      user: "who are you and what can you do?",
      assistant: "I am the Wall-Dec Enterprise ERP Copilot! I have complete knowledge of all 35 modules across Wall-Dec ERP. I can:\n\n- Guide you step-by-step through creating or editing records (Customers, Invoices, Products, Vendors, etc.).\n- Tell you where any screen is located in the menu and its direct URL route.\n- Explain field validation rules, mandatory fields, and required formats (like GSTIN, IFSC, phone numbers).\n- Clarify business rules (such as stock deduction, ledger postings, and tax calculations).\n- Help you verify user permissions and access rights.\n- Troubleshoot system errors and operational issues.\n\nHow can I help you right now?"
    },
    {
      user: "help",
      assistant: "I'm here to help! Tell me what you're trying to do in Wall-Dec ERP. For example, you can ask:\n- *\"How do I make an entry in Customer Master?\"*\n- *\"Where is the Product Catalog screen?\"*\n- *\"What fields are required for creating an invoice?\"*\n- *\"Can an accountant delete purchase orders?\"*"
    }
  ];

  for (const g of greetings) {
    dataset.push(createPair(g.user, g.assistant, 'GREETINGS'));
  }

  // ==========================================
  // 2. PAGE OVERVIEW, MODULE EXPLANATION & NAVIGATION
  // ==========================================
  const [pages] = await conn.query('SELECT * FROM pages ORDER BY page_code ASC');

  for (const p of pages) {
    const purpose = p.user_purpose || p.ai_purpose || p.purpose || `${p.page_name} provides comprehensive management for ${p.owner_module || 'ERP operations'}.`;
    const route = p.route_path || `/${p.page_code.toLowerCase()}`;
    const moduleName = p.owner_module || p.module_id || 'Administration';

    // Q1: What is this page / business module? (e.g., "i need to know about the wall decorator business")
    dataset.push(createPair(
      `I need to know about ${p.page_name}`,
      `The **${p.page_name}** module in Wall-Dec ERP is designed for ${purpose.toLowerCase()}\n\n` +
      `**Key Capabilities:**\n` +
      `- Centralized tracking and administration under the **${moduleName}** section.\n` +
      `- Standardized data validation to prevent data entry mistakes.\n` +
      `- Complete audit tracking for every create, edit, or approval action.\n\n` +
      `You can find this screen by navigating to **${moduleName} > ${p.page_name}** in your navigation menu, or by visiting the route \`${route}\`.`,
      'MODULE_EXPLANATION',
      p.page_code
    ));

    dataset.push(createPair(
      `What is ${p.page_name} used for in Wall-Dec ERP?`,
      `In Wall-Dec ERP, **${p.page_name}** (${p.page_code}) is used to manage ${purpose.toLowerCase()}\n\n` +
      `It belongs to the **${moduleName}** module and operates as a ${p.page_type || 'standard transactional'} page. ` +
      `To open it, click **${moduleName} > ${p.page_name}** from the left navigation bar (direct route: \`${route}\`).`,
      'MODULE_EXPLANATION',
      p.page_code
    ));

    // Q2: Screen Navigation Link
    dataset.push(createPair(
      `I need ${p.page_name} screen link`,
      `You can access **${p.page_name}** in Wall-Dec ERP through either of these methods:\n\n` +
      `1. **Navigation Menu:** Open the sidebar and click **${moduleName} > ${p.page_name}**.\n` +
      `2. **Direct Browser Route:** Navigate directly to \`${route}\`.\n\n` +
      `*Note: Ensure your user role has View access for ${p.page_name} before navigating.*`,
      'SCREEN_NAVIGATION',
      p.page_code
    ));

    dataset.push(createPair(
      `Where can I find the ${p.page_name} page?`,
      `You can find **${p.page_name}** under the **${moduleName}** group in the left-hand navigation menu. The URL route for this screen is \`${route}\`.`,
      'SCREEN_NAVIGATION',
      p.page_code
    ));
  }

  // ==========================================
  // 3. STEP-BY-STEP DATA ENTRY & "HOW-TO" GUIDES
  // ==========================================
  // Collect fields by page
  const [allFields] = await conn.query('SELECT pf.*, p.page_name, p.owner_module, p.route_path FROM page_fields pf JOIN pages p ON pf.page_code = p.page_code ORDER BY pf.page_code, pf.is_mandatory DESC');

  const fieldsByPage = {};
  for (const f of allFields) {
    if (!fieldsByPage[f.page_code]) fieldsByPage[f.page_code] = [];
    fieldsByPage[f.page_code].push(f);
  }

  for (const p of pages) {
    const pFields = fieldsByPage[p.page_code] || [];
    const route = p.route_path || `/${p.page_code.toLowerCase()}`;
    const moduleName = p.owner_module || p.module_id || 'Administration';

    let requiredListText = "";
    let optionalListText = "";

    if (pFields.length > 0) {
      const requiredFields = pFields.filter(f => f.is_mandatory);
      const optionalFields = pFields.filter(f => !f.is_mandatory);

      if (requiredFields.length > 0) {
        requiredListText = requiredFields.map(f => {
          let desc = `- **${f.field_name}** *(Mandatory)*: ${f.business_purpose || f.structural_behavior || 'Enter a valid value'}`;
          if (f.regex_pattern) desc += ` (Pattern: \`${f.regex_pattern}\`)`;
          if (f.character_rules) desc += ` [Rule: ${f.character_rules}]`;
          return desc;
        }).join('\n');
      }

      if (optionalFields.length > 0) {
        optionalListText = optionalFields.map(f => {
          let desc = `- **${f.field_name}**: ${f.business_purpose || f.structural_behavior || 'Optional value'}`;
          return desc;
        }).join('\n');
      }
    } else {
      requiredListText = "- Enter all fields marked with an asterisk (*).";
    }

    // Step-by-step How-To prompt: "how to make entry in customer master and what i need to enter the data?"
    const howToResponse = 
      `To make a new entry in **${p.page_name}**:\n\n` +
      `1. **Navigate to the Screen:** Open the left navigation sidebar and click **${moduleName} > ${p.page_name}** (or go to \`${route}\`).\n` +
      `2. **Initiate New Record:** Click the **'+ New'** or **'Add ${p.page_name.replace(/Master|List|Report/i, '').trim() || 'Record'}'** button at the top of the table.\n` +
      `3. **Fill in Mandatory Information:**\n` +
      `${requiredListText}\n\n` +
      (optionalListText ? `4. **Optional Details (if applicable):**\n${optionalListText}\n\n` : '') +
      `5. **Submit & Save:** Click the **Save** button. The system will validate all fields against business rules, record an audit event, and immediately make the record available for active transactions.`;

    dataset.push(createPair(
      `How to make entry in ${p.page_name.toLowerCase()} and what I need to enter the data?`,
      howToResponse,
      'STEP_BY_STEP_HOWTO',
      p.page_code
    ));

    dataset.push(createPair(
      `How do I add a new record in ${p.page_name}?`,
      howToResponse,
      'STEP_BY_STEP_HOWTO',
      p.page_code
    ));

    dataset.push(createPair(
      `What are the required fields for ${p.page_name}?`,
      `For **${p.page_name}**, the required fields are:\n\n${requiredListText}\n\nAll mandatory fields must be completed before the system will allow saving.`,
      'FIELD_VALIDATION',
      p.page_code
    ));
  }

  // ==========================================
  // 4. BUSINESS RULES & LOGIC EXPLANATIONS
  // ==========================================
  const [rules] = await conn.query('SELECT br.*, p.page_name FROM business_rules br JOIN pages p ON br.page_code = p.page_code');
  for (const r of rules) {
    const ruleText = r.rule_description || 'Standard accounting and operational control policy applies.';
    dataset.push(createPair(
      `What is the business rule for "${r.rule_id}" in ${r.page_name}?`,
      `In **${r.page_name}**, the business rule **"${r.rule_id}"** states:\n\n` +
      `"${ruleText}"\n\n` +
      `**Why it matters:** This rule is strictly enforced by the ERP (${r.evidence_type || 'ACCOUNTING_CONTROL'}) to safeguard data integrity and audit compliance. The system automatically validates this condition before committing changes.`,
      'BUSINESS_RULE',
      r.page_code
    ));

    dataset.push(createPair(
      `Can I bypass the rule "${r.rule_id}" in ${r.page_name}?`,
      `No, the rule **"${r.rule_id}"** in **${r.page_name}** cannot be bypassed. It enforces ${r.evidence_type || 'strict validation'} to ensure historical data and ledger balance integrity.`,
      'BUSINESS_RULE',
      r.page_code
    ));
  }

  // ==========================================
  // 5. ROLE PERMISSIONS & ACCESS CONTROL (RBAC)
  // ==========================================
  const [perms] = await conn.query('SELECT rp.*, p.page_name FROM page_role_permissions rp JOIN pages p ON rp.page_code = p.page_code');
  for (const pm of perms) {
    const allowedActions = [];
    if (pm.can_view) allowedActions.push('View records');
    if (pm.can_create) allowedActions.push('Create new records');
    if (pm.can_update) allowedActions.push('Edit existing records');
    if (pm.can_delete) allowedActions.push('Delete records');
    if (pm.can_approve) allowedActions.push('Approve workflows');

    const deniedActions = [];
    if (!pm.can_create) deniedActions.push('Create');
    if (!pm.can_update) deniedActions.push('Edit');
    if (!pm.can_delete) deniedActions.push('Delete');
    if (!pm.can_approve) deniedActions.push('Approve');

    dataset.push(createPair(
      `What permissions does a "${pm.role_name}" have in ${pm.page_name}?`,
      `In **${pm.page_name}**, users with the **${pm.role_name}** role have the following authorizations:\n\n` +
      `**Allowed Actions:**\n` +
      (allowedActions.length > 0 ? allowedActions.map(a => `- ✅ ${a}`).join('\n') : '- ❌ No active permissions') + '\n\n' +
      (deniedActions.length > 0 ? `**Restricted Actions:**\n${deniedActions.map(d => `- 🚫 Cannot ${d}`).join('\n')}\n\n` : '') +
      `*Policy Note:* ${pm.field_restrictions || pm.operational_notes || 'Standard company role policies apply.'}`,
      'ROLE_PERMISSIONS',
      pm.page_code
    ));

    // Can X delete?
    dataset.push(createPair(
      `Can a ${pm.role_name} delete entries in ${pm.page_name}?`,
      pm.can_delete 
        ? `Yes, users with the **${pm.role_name}** role are authorized to delete records in **${pm.page_name}**. An audit record is logged whenever a deletion occurs.`
        : `No, users with the **${pm.role_name}** role **do not have permission** to delete records in **${pm.page_name}**. Deletion is restricted to administrator roles to protect historical business data.`,
      'ROLE_PERMISSIONS',
      pm.page_code
    ));
  }

  // ==========================================
  // 6. SCENARIO SIMULATIONS & TROUBLESHOOTING (595 Scenarios transformed to Q&A)
  // ==========================================
  const [scenarios] = await conn.query('SELECT s.*, p.page_name FROM brain_scenarios s JOIN pages p ON s.page_code = p.page_code');
  for (const s of scenarios) {
    dataset.push(createPair(
      `In ${s.page_name}, what happens if ${s.scenario_text.toLowerCase().replace(/^user\s+/i, '')}?`,
      `Here is what happens in **${s.page_name}** for this scenario:\n\n` +
      `**System Behavior:**\n${s.what_happens}\n\n` +
      `**Recommended Action / Resolution:**\n${s.workaround || 'Ensure all required fields meet validation constraints and re-attempt the action.'}`,
      'TROUBLESHOOTING_SCENARIO',
      s.page_code
    ));
  }

  // ==========================================
  // 7. COMMON BUG KNOWLEDGE & FIXES
  // ==========================================
  const [bugs] = await conn.query('SELECT b.*, p.page_name FROM bug_knowledge b LEFT JOIN pages p ON b.page_code = p.page_code');
  for (const b of bugs) {
    dataset.push(createPair(
      `How do I resolve or prevent the issue "${b.title}" in ${b.page_name || 'Wall-Dec ERP'}?`,
      `To address the issue **"${b.title}"** in **${b.page_name || 'the system'}**:\n\n` +
      `**Cause of the Issue:**\n${b.root_cause || 'Identified edge condition during high-volume operations.'}\n\n` +
      `**Impact:**\n${b.business_impact || 'May cause unexpected validation warning or blocked transaction.'}\n\n` +
      `**Solution / Prevention Steps:**\n${b.solution_summary || b.resolution_notes || 'Ensure consistent data entry and refresh the form before re-submitting.'}`,
      'BUG_KNOWLEDGE',
      b.page_code
    ));
  }

  // ==========================================
  // 8. END-TO-END OPERATIONAL BUSINESS WORKFLOWS (Cross-Module SOPs)
  // ==========================================
  const operationalWorkflows = [
    {
      queries: [
        "now i need to close the shop so what i have to do give me the step",
        "how do i close the shop at end of day?",
        "what is the daily closing procedure in Wall-Dec ERP?",
        "give me the checklist for closing the counter and showroom tonight",
        "steps for day end settlement and cash closing"
      ],
      response:
        "Here is the complete **End-of-Day Shop Closing Procedure** for Wall-Dec ERP:\n\n" +
        "1. **Finalize Open Counter Invoices:**\n" +
        "   - Navigate to **Billing > Counter Sales**.\n" +
        "   - Ensure all pending, held, or draft sales bills are either submitted as finalized invoices or cleared.\n\n" +
        "2. **Cash Drawer & Collection Reconciliation:**\n" +
        "   - Count physical cash in your drawer.\n" +
        "   - Open **Accounts > Day Book / Daily Collection Report**.\n" +
        "   - Verify that physical cash matches the system **Cash Total**.\n" +
        "   - Reconcile digital collections (UPI QR, Card swipe POS batch, Netbanking) against your bank slips or soundbox logs.\n\n" +
        "3. **Record Daily Petty Cash Expenses:**\n" +
        "   - Go to **Accounts > Expense Voucher**.\n" +
        "   - Record any operational expenses paid in cash today (porter wages, transport, shop refreshments, cleaning).\n\n" +
        "4. **Review Dispatches & Site Installations:**\n" +
        "   - Open **Order Management > Dispatch Pipeline**.\n" +
        "   - Confirm all wallpaper rolls, adhesives, and borders sent out for customer delivery or contractor installation today are marked as **Dispatched**.\n\n" +
        "5. **Generate the Day End Report:**\n" +
        "   - Open **Reports > Daily Sales Summary**.\n" +
        "   - Print or export the daily turnover, GST collection, and mode-of-payment breakdown for store manager audit.\n\n" +
        "6. **Secure Session Logout:**\n" +
        "   - Click your profile icon at top right and choose **Logout** to close your active billing terminal session."
    },
    {
      queries: [
        "what should i do in the morning when opening the store?",
        "how do i start the day in Wall-Dec ERP?",
        "morning showroom opening checklist"
      ],
      response:
        "Here is the **Morning Store Opening Checklist** in Wall-Dec ERP:\n\n" +
        "1. **Terminal Login:** Sign in to Wall-Dec ERP using your authorized credentials.\n" +
        "2. **Verify Opening Cash Float:** Check the cash drawer and confirm opening cash matches yesterday's closing balance in **Accounts > Day Book**.\n" +
        "3. **Check Today's Schedule:** Open **Order Management > Dispatch Pipeline** to view customer deliveries, site measurements, and wall decorator installations scheduled for today.\n" +
        "4. **Review Low Stock Alerts:** Open **Inventory > Product Catalog** to identify wallpaper rolls running low and plan supplier purchase orders.\n" +
        "5. **Prepare Counter:** Open **Billing > Counter Sales** and ensure thermal receipt printer and barcode scanner are connected and ready."
    },
    {
      queries: [
        "a customer came to buy wallpaper, what are the steps from start to finish?",
        "how to handle a retail customer order from selection to billing?",
        "walk-in customer sales process step by step"
      ],
      response:
        "Here is the complete **Walk-in Customer Sales Journey** in Wall-Dec ERP:\n\n" +
        "1. **Customer Verification / Registration:**\n" +
        "   - Search customer by mobile number in **Admin > Customer Master**.\n" +
        "   - If new walk-in, click **'+ New Customer'**, enter Name, Phone, and Address, and click Save.\n\n" +
        "2. **Stock & Design Selection:**\n" +
        "   - Open **Product Catalog & Taxonomy > Design Name Master**.\n" +
        "   - Verify available roll quantity and ensure all rolls are from the **same shade/batch number** to avoid visual color variation on walls.\n\n" +
        "3. **Advance Deposit (for Special Orders):**\n" +
        "   - If client requires custom ordering or reserved inventory, open **Billing > Customer Advance Entry** to issue an advance token receipt.\n\n" +
        "4. **Wall Decorator Assignment (if Installation needed):**\n" +
        "   - Go to **Masters > Wall Decorator Master** to link an installation contractor to the customer's project.\n\n" +
        "5. **Generate Final Tax Invoice:**\n" +
        "   - Open **Billing > Counter Sales / Sales Invoicing**.\n" +
        "   - Add items, quantity, and apply advance token deduction if applicable (GST is computed automatically).\n\n" +
        "6. **Payment & Receipt:**\n" +
        "   - Select payment mode (Cash, UPI QR, Card, or Bank).\n" +
        "   - Click Save and print the official Tax Invoice with barcode for delivery."
    },
    {
      queries: [
        "a supplier truck arrived with wallpaper rolls, what is the step-by-step inward process?",
        "how do i receive purchase stock into warehouse?",
        "step by step supplier inward and payment process"
      ],
      response:
        "Here is the **Supplier Stock Inward Workflow** in Wall-Dec ERP:\n\n" +
        "1. **Physical Unloading & Verification:**\n" +
        "   - Unload rolls and compare physical carton count against the vendor's Delivery Challan / Invoice.\n\n" +
        "2. **Record Inward in ERP:**\n" +
        "   - Navigate to **Inventory > Stock Inward Entry** (or `/stock-inward`).\n" +
        "   - Select the supplier from **Vendor Master**.\n" +
        "   - Enter Vendor Invoice Number and Date.\n\n" +
        "3. **Item & Batch Entry:**\n" +
        "   - Add each wallpaper product, quantity, shade/batch number, and roll length.\n" +
        "   - Enter unit purchase price and freight/landing cost (input GST is calculated automatically).\n\n" +
        "4. **Submit Inward:**\n" +
        "   - Click **Save Inward**. The system immediately increments inventory on hand and logs ledger liability in Accounts Payable.\n\n" +
        "5. **Payment Settlement:**\n" +
        "   - When payment terms mature, navigate to **Accounts > Dealer Payment Entry** to clear the invoice balance via bank transfer or cheque."
    },
    {
      queries: [
        "a customer brought back 2 rolls of wallpaper to return or exchange, how do i process it?",
        "how to handle returns and refunds in the erp?",
        "what are the steps for sales return or damaged item exchange?"
      ],
      response:
        "Here is how to process a **Customer Return or Exchange** in Wall-Dec ERP:\n\n" +
        "1. **Inspect Returned Goods:**\n" +
        "   - Check that rolls are unopened, intact in original plastic wrapping, and match the original batch number.\n\n" +
        "2. **Open Sales Return:**\n" +
        "   - Go to **Billing > Sales Return / Credit Note**.\n" +
        "   - Enter or scan the **Original Sales Invoice Number** to pull customer details, items, and tax rates.\n\n" +
        "3. **Select Return Items & Reason:**\n" +
        "   - Enter return quantity (e.g. 2 rolls).\n" +
        "   - Select reason: *Excess rolls returned*, *Shade mismatch*, or *Damaged roll*.\n" +
        "   - If marked *Damaged*, the system isolates them into a damaged write-off bin rather than active sellable stock.\n\n" +
        "4. **Issue Refund or Credit Note:**\n" +
        "   - Choose settlement: **Credit Note** (credited to customer account for next purchase) or **Cash/UPI Refund**.\n" +
        "5. **Save & Print:**\n" +
        "   - Click Save. Inventory stock increases by 2 rolls, and customer ledger is credited."
    },
    {
      queries: [
        "a client requested wallpaper installation at their home, how do i manage the wall decorator workflow?",
        "how to assign a wall decorator to a customer order?"
      ],
      response:
        "Here is the **Wall Decorator Contractor Workflow** in Wall-Dec ERP:\n\n" +
        "1. **Customer & Site Details:**\n" +
        "   - Ensure customer address and site contact are entered in **Admin > Customer Master**.\n\n" +
        "2. **Select & Assign Decorator:**\n" +
        "   - Go to **Masters > Wall Decorator Master**.\n" +
        "   - Choose an active contractor and create a Job Assignment linked to the Customer Sales Order.\n\n" +
        "3. **Material Dispatch:**\n" +
        "   - Open **Order Management > Dispatch Pipeline**.\n" +
        "   - Dispatch the required rolls and wallpaper adhesive tubes to the site.\n\n" +
        "4. **Site Completion & Verification:**\n" +
        "   - Once installation is done, verify the customer's satisfaction confirmation.\n\n" +
        "5. **Labor / Commission Settlement:**\n" +
        "   - In Wall Decorator Master / Contractor Accounts, approve the labor rate payout and disburse payment."
    },
    {
      queries: [
        "how do i do a physical stock count and adjust stock differences in wall-dec erp?",
        "inventory cycle count and stock adjustment steps"
      ],
      response:
        "Here is the **Physical Stock Audit & Adjustment Procedure** in Wall-Dec ERP:\n\n" +
        "1. **Generate Stock Audit Sheet:**\n" +
        "   - Open **Reports > Current Stock Inventory**.\n" +
        "   - Print or export the stock sheet grouped by warehouse rack and product category.\n\n" +
        "2. **Perform Physical Roll Count:**\n" +
        "   - Physically count rolls on shelves and record actual counts on the sheet.\n\n" +
        "3. **Reconcile Differences in ERP:**\n" +
        "   - Open **Inventory > Stock Adjustment**.\n" +
        "   - If physical stock is **LESS** (shortage/damage): Select *Deduction*, enter difference quantity, and choose reason (Damaged/Lost/Sample usage).\n" +
        "   - If physical stock is **MORE** (surplus): Select *Addition*, enter surplus quantity, and attach purchase order reference.\n\n" +
        "4. **Manager Approval:**\n" +
        "   - Submit adjustment. A Store Manager or Admin approves the change, updating valuation and logging an audit entry."
    }
  ];

  for (const wf of operationalWorkflows) {
    for (const q of wf.queries) {
      dataset.push(createPair(q, wf.response, 'OPERATIONAL_WORKFLOW'));
    }
  }

  console.log(`Total Conversational Pairs Generated: ${dataset.length}`);

  // Shuffle dataset
  const shuffled = shuffle(dataset);

  // Train / Val split (90% / 10%)
  const valCount = Math.max(50, Math.floor(shuffled.length * 0.1));
  const valData = shuffled.slice(0, valCount);
  const trainData = shuffled.slice(valCount);

  // Write ChatML format
  fs.writeFileSync(path.join(DATASET_DIR, 'train.jsonl'), trainData.map(e => JSON.stringify(e)).join('\n'), 'utf8');
  fs.writeFileSync(path.join(DATASET_DIR, 'val.jsonl'), valData.map(e => JSON.stringify(e)).join('\n'), 'utf8');

  // Also write Alpaca format for compatibility
  const alpacaData = trainData.map(e => ({
    instruction: e.messages[1].content,
    input: "",
    output: e.messages[2].content,
    category: e.category,
    page_code: e.page_code
  }));
  fs.writeFileSync(path.join(DATASET_DIR, 'train_alpaca.jsonl'), alpacaData.map(e => JSON.stringify(e)).join('\n'), 'utf8');

  // Metadata summary
  const catCounts = {};
  for (const item of shuffled) {
    catCounts[item.category] = (catCounts[item.category] || 0) + 1;
  }

  const meta = {
    dataset_name: "wall_dec_conversational_erp_copilot",
    version: "2.0.0",
    created_at: new Date().toISOString(),
    total_examples: shuffled.length,
    train_examples: trainData.length,
    val_examples: valData.length,
    format: "Conversational Copilot Q&A",
    categories: catCounts
  };

  fs.writeFileSync(path.join(DATASET_DIR, 'dataset_metadata.json'), JSON.stringify(meta, null, 2), 'utf8');
  console.log('Conversational dataset saved successfully:', meta);

  await conn.end();
}

buildConversationalDataset().catch(err => {
  console.error('Error generating conversational dataset:', err);
  process.exit(1);
});
