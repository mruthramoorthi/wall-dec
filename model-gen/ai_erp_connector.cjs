/**
 * Wall-Dec Enterprise ERP - AI Brain & Database Connector
 * Connects the 3B Model (Ollama) with Live MySQL Database & Application Code.
 * 
 * Config file: ./ai_service_config.json
 * Can be run locally or deployed on a production cloud server.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const mysql = require('/opt/lampp/htdocs/wall-dec/backend/node_modules/mysql2/promise');

// 1. Load Configuration File
const CONFIG_PATH = path.join(__dirname, 'ai_service_config.json');

let config = {};
if (fs.existsSync(CONFIG_PATH)) {
  try {
    config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch (err) {
    console.error('Warning: Failed to parse ai_service_config.json, falling back to defaults:', err.message);
  }
}

// Environment variable overrides (useful for server hosting like Docker, PM2, or AWS/DigitalOcean)
const DB_HOST = process.env.DB_HOST || config.database?.host || 'localhost';
const DB_PORT = parseInt(process.env.DB_PORT || config.database?.port || 3306);
const DB_USER = process.env.DB_USER || config.database?.user || 'root';
const DB_PASS = process.env.DB_PASS !== undefined ? process.env.DB_PASS : (config.database?.password || '');
const APP_DB = process.env.APP_DB || config.database?.app_db || 'inventory_erp';
const BRAIN_DB = process.env.BRAIN_DB || config.database?.brain_db || 'software_ai_brain';

const OLLAMA_URL = process.env.OLLAMA_URL || config.ollama?.api_url || 'http://localhost:11434';
const MODEL_NAME = process.env.MODEL_NAME || config.ollama?.model_name || 'wall-dec-brain:3b';
const SERVER_PORT = parseInt(process.env.PORT || config.server?.port || 5005);

// 2. MySQL Connection Pools
const appDbPool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASS,
  database: APP_DB,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true
});

const brainDbPool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASS,
  database: BRAIN_DB,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// 3. Dynamic Live Business Context Extractor
async function getLiveBusinessContext(userQuery) {
  const q = userQuery.toLowerCase();
  const contextParts = [];

  try {
    // Check if query is asking for stock numbers, quantities, or pieces
    if (q.includes('stock') || q.includes('inventory') || q.includes('rolls') || q.includes('pieces') || q.includes('items available') || q.includes('qty')) {
      const [[stockSummary]] = await appDbPool.query(`
        SELECT 
          COUNT(*) as total_designs,
          ROUND(AVG(selling_price_per_piece), 2) as avg_price,
          MIN(selling_price_per_piece) as min_price,
          MAX(selling_price_per_piece) as max_price
        FROM stock_master 
        WHERE delete_datetime IS NULL
      `);

      // Real physical stock pieces: Inwarded pieces minus Billed pieces
      const [[qtySummary]] = await appDbPool.query(`
        SELECT 
          COALESCE(SUM(si.pieces), 0) as total_inward_pieces,
          COALESCE((SELECT SUM(bi.pieces) FROM bill_items bi WHERE bi.delete_datetime IS NULL), 0) as total_sold_pieces,
          (COALESCE(SUM(si.pieces), 0) - COALESCE((SELECT SUM(bi.pieces) FROM bill_items bi WHERE bi.delete_datetime IS NULL), 0)) as current_balance_pieces
        FROM stock_inward si 
        WHERE si.delete_datetime IS NULL
      `);

      // Top available items breakdown
      const [topItems] = await appDbPool.query(`
        SELECT 
          sm.design_number,
          COALESCE(dn.design_name, CONCAT('Design #', sm.design_number)) as item_name,
          COALESCE(pn.product_name, 'Wallpaper') as product_type,
          (COALESCE(SUM(si.pieces), 0) - COALESCE(sold.sold_pieces, 0)) as balance_qty
        FROM stock_master sm
        LEFT JOIN design_name_master dn ON sm.design_name_uid = dn.uid
        LEFT JOIN product_name_master pn ON sm.product_name_uid = pn.uid
        LEFT JOIN stock_inward si ON sm.uid = si.stock_uid AND si.delete_datetime IS NULL
        LEFT JOIN (
          SELECT stock_uid, SUM(pieces) as sold_pieces 
          FROM bill_items 
          WHERE delete_datetime IS NULL 
          GROUP BY stock_uid
        ) sold ON sm.uid = sold.stock_uid
        WHERE sm.delete_datetime IS NULL
        GROUP BY sm.uid, sm.design_number, dn.design_name, pn.product_name
        HAVING balance_qty > 0
        ORDER BY balance_qty DESC 
        LIMIT 5
      `);

      const topList = topItems.map(i => `Design #${i.design_number} (${i.item_name}): ${i.balance_qty} pcs`).join(', ');

      contextParts.push(
        `[LIVE DATABASE STOCK QUANTITY SNAPSHOT]: ` +
        `Total Available Physical Stock Quantity = ${Number(qtySummary.current_balance_pieces).toLocaleString('en-IN')} pieces across ${stockSummary.total_designs} unique designs ` +
        `(Total Inwarded: ${Number(qtySummary.total_inward_pieces).toLocaleString('en-IN')} pcs, Total Sold: ${Number(qtySummary.total_sold_pieces).toLocaleString('en-IN')} pcs). ` +
        `Highest Stock Designs: ${topList}. ` +
        `Selling Price Range: ₹${stockSummary.min_price || 0} to ₹${stockSummary.max_price || 0} per piece.`
      );
    }

    // Check if query is asking about cash, cash in hand, balance, or bank funds
    if (q.includes('cash') || q.includes('balance') || q.includes('in hand') || q.includes('bank balance') || q.includes('funds')) {
      const today = new Date().toISOString().slice(0, 10);
      const [[cashSummary]] = await appDbPool.query(`
        SELECT 
          COALESCE(SUM(amount), 0) as net_cash_in_hand,
          COALESCE(SUM(CASE WHEN transaction_date = ? THEN amount ELSE 0 END), 0) as cash_inflow_today
        FROM account_transactions 
        WHERE payment_mode = 'cash' AND delete_datetime IS NULL
      `, [today]);

      const [[bankSummary]] = await appDbPool.query(`
        SELECT 
          COALESCE(SUM(amount), 0) as net_bank_funds
        FROM account_transactions 
        WHERE payment_mode IN ('bank', 'upi') AND delete_datetime IS NULL
      `);

      contextParts.push(
        `[LIVE DATABASE CASH & BANK SNAPSHOT]: ` +
        `Current Net Cash in Hand = ₹${Number(cashSummary.net_cash_in_hand).toLocaleString('en-IN')}. ` +
        `Cash received today (${today}) = ₹${Number(cashSummary.cash_inflow_today).toLocaleString('en-IN')}. ` +
        `Bank & UPI Ledger Balance = ₹${Number(bankSummary.net_bank_funds).toLocaleString('en-IN')}. ` +
        `(Data source: active account_transactions table in inventory_erp).`
      );
    }

    // Check if query is asking for sales, billing, or turnover
    if (q.includes('sale') || q.includes('bill') || q.includes('turnover') || q.includes('revenue') || q.includes('today')) {
      const today = new Date().toISOString().slice(0, 10);
      const [[todaySales]] = await appDbPool.query(`
        SELECT 
          COUNT(*) as bill_count,
          COALESCE(SUM(grand_total), 0) as total_turnover,
          COALESCE(SUM(tax_amount), 0) as total_gst,
          COALESCE(SUM(due_amount), 0) as outstanding_credit
        FROM bill_master 
        WHERE DATE(entry_datetime) = ? AND delete_datetime IS NULL
      `, [today]);

      const [[overallSales]] = await appDbPool.query(`
        SELECT 
          COUNT(*) as total_bills,
          COALESCE(SUM(grand_total), 0) as lifetime_turnover
        FROM bill_master 
        WHERE delete_datetime IS NULL
      `);

      contextParts.push(
        `[LIVE SALES SNAPSHOT FOR TODAY (${today})]: ${todaySales.bill_count} invoices generated today. ` +
        `Today's Sales Turnover: ₹${todaySales.total_turnover.toLocaleString('en-IN')}. ` +
        `GST Collected Today: ₹${todaySales.total_gst.toLocaleString('en-IN')}. ` +
        `Pending Customer Credit Today: ₹${todaySales.outstanding_credit.toLocaleString('en-IN')}. ` +
        `All-time total invoices in system: ${overallSales.total_bills}.`
      );
    }

    // Check if query is asking about customers
    if (q.includes('customer') || q.includes('clients') || q.includes('buyers')) {
      const [[custSummary]] = await appDbPool.query(`
        SELECT COUNT(*) as total_customers FROM customer_master WHERE delete_datetime IS NULL
      `);
      contextParts.push(`[LIVE CUSTOMER SNAPSHOT]: Registered Active Customers in system = ${custSummary.total_customers}.`);
    }

    // Check if query is asking about orders
    if (q.includes('order') || q.includes('dispatch') || q.includes('pending')) {
      const [[orderSummary]] = await appDbPool.query(`
        SELECT COUNT(*) as total_orders FROM orders_master WHERE delete_datetime IS NULL
      `);
      contextParts.push(`[LIVE ORDERS SNAPSHOT]: Total Orders on record = ${orderSummary.total_orders}.`);
    }
  } catch (err) {
    console.error('Live Context Fetch Error:', err.message);
  }

  return contextParts.join('\n');
}

// 4. Query Ollama with Injected Live Context
async function askAiCopilot(userPrompt) {
  // Step A: Fetch real-time live database numbers
  const liveContext = await getLiveBusinessContext(userPrompt);

  let finalSystemPrompt = 
    "You are the Wall-Dec Enterprise ERP Copilot, an intelligent, helpful, and conversational AI assistant for Wall-Dec ERP. " +
    "You have complete knowledge of all screens, navigation paths, workflows, business rules, and permissions. " +
    "Always speak like a helpful human ERP consultant. Give clear, direct answers without dumping database cards.";

  if (liveContext) {
    finalSystemPrompt += "\n\nCURRENT VERIFIED LIVE DATABASE DATA:\n" + liveContext + 
      "\nWhen answering questions about current stock or sales numbers, quote these exact live database figures naturally.";
  }

  // Step B: Send to Ollama API
  const requestBody = JSON.stringify({
    model: MODEL_NAME,
    prompt: userPrompt,
    system: finalSystemPrompt,
    stream: false,
    options: {
      temperature: config.ollama?.temperature || 0.2
    }
  });

  const url = new URL(`${OLLAMA_URL}/api/generate`);
  
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: url.hostname,
      port: url.port || 11434,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestBody)
      },
      timeout: config.ollama?.timeout_ms || 30000
    }, (res) => {
      let rawData = '';
      res.on('data', chunk => rawData += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          resolve(parsed.response);
        } catch (e) {
          reject(new Error(`Failed to parse Ollama response: ${rawData}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(new Error(`Ollama Connection Error (${OLLAMA_URL}): ${err.message}`));
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Ollama request timed out after ${config.ollama?.timeout_ms || 30000}ms`));
    });

    req.write(requestBody);
    req.end();
  });
}

// 5. Diagnostics & Health Check
async function testConnections() {
  console.log('='.repeat(65));
  console.log('WALL-DEC ERP - AI BRAIN & DATABASE CONNECTOR TEST');
  console.log('='.repeat(65));
  console.log(`Config File: ${CONFIG_PATH}`);
  console.log(`Database Host: ${DB_HOST}:${DB_PORT} (User: ${DB_USER})`);
  console.log(`App Database:  ${APP_DB}`);
  console.log(`Brain Database:${BRAIN_DB}`);
  console.log(`Ollama URL:    ${OLLAMA_URL} (Model: ${MODEL_NAME})`);
  console.log('-'.repeat(65));

  // Test App DB
  try {
    const [rows] = await appDbPool.query('SELECT 1 as test');
    console.log('✅ App Database (inventory_erp): CONNECTED SUCCESSFULLY');
  } catch (err) {
    console.error('❌ App Database FAILED:', err.message);
  }

  // Test Brain DB
  try {
    const [rows] = await brainDbPool.query('SELECT COUNT(*) as page_count FROM pages');
    console.log(`✅ Brain Database (software_ai_brain): CONNECTED (${rows[0].page_count} pages indexed)`);
  } catch (err) {
    console.error('❌ Brain Database FAILED:', err.message);
  }

  // Test Ollama Service
  try {
    const testReply = await askAiCopilot("what the total no of stock today");
    console.log('✅ Ollama Model (wall-dec-brain:3b): CONNECTED & RESPONDING');
    console.log('-'.repeat(65));
    console.log('TEST PROMPT: "what the total no of stock today"');
    console.log('COPILOT RESPONSE:\n');
    console.log(testReply);
    console.log('-'.repeat(65));
  } catch (err) {
    console.error('❌ Ollama Connection FAILED:', err.message);
  }

  await appDbPool.end();
  await brainDbPool.end();
}

// 6. Optional HTTP Server Mode (To serve frontend / server hosting)
function startServer() {
  const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    if (req.url === '/api/health' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ status: 'healthy', model: MODEL_NAME, database: `${DB_HOST}/${APP_DB}` }));
    }

    // Support both /api/chat and /api/ask endpoints
    if ((req.url === '/api/chat' || req.url === '/api/ask') && req.method === 'POST') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', async () => {
        try {
          const parsed = JSON.parse(body || '{}');
          const userMessage = parsed.question || parsed.message || parsed.prompt;
          if (!userMessage) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            return res.end(JSON.stringify({ error: 'Field "question" or "message" is required' }));
          }

          const response = await askAiCopilot(userMessage);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ 
            success: true, 
            ok: true, 
            question: userMessage, 
            answer: response, 
            response 
          }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, ok: false, error: err.message }));
        }
      });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Endpoint not found' }));
  });

  server.listen(SERVER_PORT, () => {
    console.log(`🚀 Wall-Dec AI Copilot Server running on http://localhost:${SERVER_PORT}`);
    console.log(`Endpoint: POST http://localhost:${SERVER_PORT}/api/chat`);
  });
}

// Entrypoint
if (process.argv.includes('--serve')) {
  startServer();
} else if (process.argv.includes('--test') || !module.parent) {
  testConnections();
}

module.exports = {
  askAiCopilot,
  getLiveBusinessContext,
  config
};
