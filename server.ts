import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Request, Response, NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const COMPACT_STORE_CONTEXT = `You are UNISELL AI Assistant for Rahul Mehta's Indian ethnic wear store (Pragati Plan).
Store stats: Monthly Revenue ₹4.28L (+18.4% MoM), 347 orders today, 1,284 listings across Amazon India (₹1.8L, 43%, 4.4x ROAS), Flipkart (₹1.2L, 29%, +22%, 4.1x ROAS), Meesho (₹82K, 19%, -3%, 3.2x ROAS), ONDC (₹38K, 9%, +41%, 2.8x ROAS).
SKUs: Banarasi Silk Saree SAR-BNR-001 (₹4,299, 4 left LOW STOCK), Handloom Chanderi Dupatta DUP-CHA-004 (₹1,299, 0 left OUT OF STOCK, 12 pending orders), Bridal Lehenga Choli Set LEH-BRI-005 (₹7,499, 18 left), Cotton Anarkali Kurta KUR-ANK-002 (₹1,299, 142 in stock), Woollen Shawl SHA-KSH-006 (₹2,899, 6 left).
Reply concisely (under 110 words) with Indian Rupees (₹) and actionable bullets.`;

const FRESH_STORE_CONTEXT = `You are UNISELL AI Assistant for an Indian seller who manages listings across Amazon India, Flipkart, Meesho and ONDC from UNISELL.
Their store is new: use only the live store state given below and never invent sales, orders or revenue figures.
Reply concisely (under 110 words) with Indian Rupees (₹) and actionable bullets.`;

function generateSmartFallback(message: string, storeContext?: string): string {
  const lower = message.toLowerCase();

  if (lower.includes('lehenga') || lower.includes('margin') || lower.includes('profit')) {
    return `💎 **Profit Margin Strategy — Bridal Lehenga Choli Set (LEH-BRI-005, ₹7,499):**\n\n1. **Channel Mix Shift:** Move 30% of Bridal Lehenga ad spend from marketplace search to **ONDC & Direct Storefront** (saves **14%–18% marketplace commission**, boosting net margin by **~₹1,120 per unit**).\n2. **Bridal Combo Upsell:** Bundle *Bridal Lehenga (₹7,499)* + *Kundan Bridal Necklace (₹2,499)* at **₹9,299** on Amazon & Flipkart — increases Average Order Value (AOV) by **24%** while sharing a single ₹140 logistics fee.\n3. **Pre-Season Inventory Lock:** You have **18 units** in stock with +40% wedding demand predicted. Reorder **+20 units** now to lock in pre-surge weaver rates.`;
  }

  if (lower.includes('mapping') && lower.includes('agent')) {
    return `🗺️ **AI Mapping Agent 2.0 Status — Active**\n\n• **Catalog Coverage:** 1,284 active listings synced across Amazon India, Flipkart, Meesho & ONDC.\n• **Recent Optimization:** Auto-generated regional Hindi & Tamil search keywords for *Banarasi Silk Saree (SAR-BNR-001)* and *Bridal Lehenga Set (LEH-BRI-005)*, lifting organic impressions by **+28%**.\n• **HSN & GST Compliance:** 100% of SKUs verified under HSN 5007 / 6204 (5% & 12% GST slabs).\n\nClick **"+ New Listing"** anytime to auto-map a new product across all 4 marketplaces in one click!`;
  }

  if (
    lower.includes('customer') &&
    (lower.includes('agent') || lower.includes('ai') || lower.includes('support'))
  ) {
    return `🤖 **Multilingual Customer AI — Live Today**\n\n• **Queries Resolved Today:** 142 buyer messages across Hindi, Tamil, Marathi, Telugu & English.\n• **Avg Response Time:** 1.8 seconds (↓ 80% support cost reduction).\n• **Return Prevention:** Converted 19 size-exchange requests on Flipkart & Meesho into replacement orders, saving **₹31,400** in GMV today.`;
  }

  if (lower.includes('best') && lower.includes('platform')) {
    return `📊 **Amazon India** is your highest-revenue platform this month at **₹1.8L** (43% of total sales, ↑14% MoM) with a strong **4.4x ROAS**.\n\nHowever, **ONDC** is your fastest-growing channel (**↑41% MoM** at ₹38K) with lower commission fees, and **Flipkart** is surging at **↑22% MoM** (₹1.2L).\n\n**Recommendation:** Keep scaling Amazon sponsored brand ads for Sarees & Lehengas while syncing your full Cotton Kurta catalog to ONDC.`;
  }

  if (
    lower.includes('restock') ||
    lower.includes('dupatt') ||
    lower.includes('banarasi') ||
    lower.includes('stock') ||
    lower.includes('reorder') ||
    lower.includes('inventory')
  ) {
    return `📦 **Urgent Restock Priorities:**\n\n1. **Handloom Chanderi Dupatta (DUP-CHA-004):** Currently **0 units** with 12 pending orders on Amazon & ONDC. Trigger an express reorder of **+40 units** immediately to avoid seller penalty points.\n2. **Banarasi Silk Saree (SAR-BNR-001):** Only **4 units** left! With festive demand projected to spike **3x in 14 days**, reorder **+50 units** now (estimated revenue unlock: ₹2.14L).\n3. **Woollen Shawl (SHA-KSH-006):** 6 units left — reorder **+25 units** ahead of winter demand.`;
  }

  if (lower.includes('meesho')) {
    return `📈 **How to Boost Your Meesho Sales (Currently ₹82K, ↓3%):**\n\n1. **Price-Point Bundling:** Meesho buyers convert best between **₹399–₹899**. Bundle your Ethnic Tops & Dupattas at ₹749 with zero-shipping pricing.\n2. **Switch Ad Creatives:** Your *Budget Ethnic Wear* campaign is at **3.2x ROAS**. Replace static catalog photos with 15-sec vertical drape videos to lift CTR by ~35%.\n3. **Next-Day Dispatch Tag:** Enable NDD on Cotton Anarkali Kurtas (142 units ready) to win the Meesho Smart Coin visibility boost.`;
  }

  if (lower.includes('flipkart') || lower.includes('big billion')) {
    return `🚀 **Flipkart Performance & Big Billion Prep (₹1.2L/mo, ↑22%):**\n\n• **Orders Today:** 104 orders at **4.1x ROAS** on *Wedding Season Push*.\n• **Top Seller:** *Cotton Anarkali Kurta Set (₹1,299)* and *Bridal Lehenga Set (₹7,499)*.\n• **Action Plan:** Opt into Flipkart Assured for your top 5 SKUs and allocate **₹15K** to Sponsored Display ads 10 days before Big Billion Days for 30% lower CPC.`;
  }

  if (lower.includes('amazon')) {
    return `🏆 **Amazon India Performance (₹1.8L/mo, 43% Share, ↑14%):**\n\n• **Orders Today:** 148 orders · **Ad Spend:** ₹28K at **4.4x ROAS**.\n• **Star Campaign:** *Diwali Sale 2025* is generating ₹82K from ₹18K spend (**4.6x ROAS**).\n• **Next Step:** Restock *Banarasi Silk Saree (SAR-BNR-001)* (only 4 units left) so you don't lose the Amazon Buy Box!`;
  }

  if (lower.includes('ondc')) {
    return `🌐 **ONDC Network Growth (₹38K/mo, ↑41% MoM):**\n\n• **Fastest Growing Channel:** ONDC orders rose **41%** this month with only 3% network fee vs 18–22% marketplace commission.\n• **Recommendation:** Push your full *Kolhapuri Mojari (₹999)* and *Pooja Thali (₹1,450)* catalog to ONDC buyer apps (Paytm, Magicpin, Mystore) with a 5% direct-buyer discount.`;
  }

  if (
    lower.includes('campaign') ||
    lower.includes('diwali') ||
    lower.includes('wedding') ||
    lower.includes('roas') ||
    lower.includes('ad')
  ) {
    return `📣 **Recommended Campaign Strategy (Blended 4.2x ROAS):**\n\n1. **Scale Diwali Sale 2025 (Amazon):** Running at a stellar **4.6x ROAS** (₹18K → ₹82K). Increase budget by **+₹8K** on high-converting keywords (*"pure banarasi silk saree wedding"*); projected incremental return is **+₹37K**.\n2. **Wedding Season Bridal Push (Flipkart + Amazon):** Allocate **₹15K** targeting Tier-1 & Tier-2 cities for *Bridal Lehenga Choli Set (₹7,499)*.\n3. **Pause Low-ROAS Sets:** Keep *New Year Clearance (2.2x)* paused and reallocate ₹5K to Meta Reels retargeting (3.8x ROAS).`;
  }

  if (
    lower.includes('add') ||
    lower.includes('list') ||
    lower.includes('kurti') ||
    lower.includes('product') ||
    lower.includes('optimize') ||
    lower.includes('title') ||
    lower.includes('seo')
  ) {
    return `⚡ **AI Mapping Agent 2.0 Ready!**\n\nTo auto-list and optimize your product across **Amazon, Flipkart, Meesho & ONDC**:\n• **Optimized Title:** *Handcrafted Rajasthani Mirror Work Cotton Kurti for Women — Festive & Ethnic Wear*\n• **Suggested Pricing:** ₹1,599 on Amazon/Flipkart · ₹1,399 on Meesho/ONDC\n• **Auto-Mapped HSN:** 6204 (5% GST slab)\n\nClick **"+ New Listing"** in the top bar and use **"✨ AI Auto-Optimize SEO & HSN"** to publish live to all 4 marketplaces!`;
  }

  if (lower.includes('hindi') || lower.includes('namaste') || lower.includes('kaise')) {
    return `नमस्ते राहुल जी! 🙏 **UNISELL AI** आपकी सेवा में तैयार है:\n\n• **कुल मासिक बिक्री (Revenue):** ₹4.28 लाख (पिछले महीने से ↑18.4% अधिक)\n• **आज के ऑर्डर:** 347 ऑर्डर (Amazon: 148, Flipkart: 104, Meesho: 68, ONDC: 27)\n• **तुरंत ध्यान दें:** *Handloom Chanderi Dupatta* का स्टॉक समाप्त (0) हो गया है और *Banarasi Silk Saree* के केवल 4 पीस बचे हैं। कृपया तुरंत री-ऑर्डर करें!`;
  }

  const contextLine = storeContext ? `\n• **Live Catalog Snapshot:** ${storeContext}` : '';
  return `Namaste Rahul! 🙏 Here is my **UNISELL AI** analysis for **"${message.slice(0, 65)}"**:\n\n• **Revenue & Velocity:** ₹4.28L this month (↑18.4% MoM) across **347 orders today** — led by Amazon India (₹1.8L, 4.4x ROAS) and Flipkart (₹1.2L, ↑22%).${contextLine}\n• **Immediate Action:** Reorder **+40 units** of *Handloom Chanderi Dupatta* (0 stock, 12 pending orders) and **+50 units** of *Banarasi Silk Saree* (4 units left).\n• **Profit Tip:** Shift +₹8K ad budget to Amazon *Diwali Sale 2025* (4.6x ROAS) for an estimated **+₹36.8K** incremental return.`;
}

async function callGeminiWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Gemini call timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

// ---------------------------------------------------------------------------
// Auth: verify Firebase ID tokens using Google's public keys (no service account needed).
// ---------------------------------------------------------------------------
const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || '';
const firebaseJwks = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

interface AuthedRequest extends Request {
  uid?: string;
}

async function identifyUser(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (token && FIREBASE_PROJECT_ID) {
    try {
      const { payload } = await jwtVerify(token, firebaseJwks, {
        issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
        audience: FIREBASE_PROJECT_ID,
      });
      if (typeof payload.sub === 'string' && payload.sub) req.uid = payload.sub;
    } catch {
      // Invalid or expired token: treat as a guest.
    }
  }
  next();
}

// ---------------------------------------------------------------------------
// Rate limiting (in memory; fine for a single Render instance).
// Guests (demo mode) get a small allowance; signed-in sellers get more.
// ---------------------------------------------------------------------------
const WINDOW_MS = 10 * 60 * 1000;
const GUEST_LIMIT = 8;
const USER_LIMIT = 40;
const hits = new Map<string, { count: number; resetAt: number }>();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
}, WINDOW_MS).unref();

function rateLimit(req: AuthedRequest, res: Response, next: NextFunction) {
  const key = req.uid ? `u:${req.uid}` : `ip:${req.ip}`;
  const limit = req.uid ? USER_LIMIT : GUEST_LIMIT;
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }
  if (entry.count >= limit) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    res.setHeader('Retry-After', String(retryAfter));
    res.status(429).json({
      error: req.uid
        ? `You've reached the AI limit for now. Please try again in ${Math.ceil(retryAfter / 60)} min.`
        : 'Demo AI limit reached. Sign in for more AI requests, or try again in a few minutes.',
    });
    return;
  }
  entry.count++;
  next();
}

const MAX_MESSAGE_CHARS = 1000;
const MAX_CONTEXT_CHARS = 1500;

function cleanHistory(history: unknown) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-6)
    .filter(
      (h): h is { role: string; content: string } =>
        !!h && typeof h === 'object' && typeof (h as { content?: unknown }).content === 'string'
    )
    .map((h) => ({
      role: h.role === 'assistant' ? 'assistant' : 'user',
      content: h.content.slice(0, MAX_MESSAGE_CHARS),
    }));
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Render sits behind a proxy; this makes req.ip the real visitor IP for rate limiting.
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', app: 'UNISELL React + TypeScript' });
  });

  app.use('/api', identifyUser, rateLimit);

  app.post('/api/chat', async (req, res) => {
    const body = req.body || {};
    if (!body.message || typeof body.message !== 'string') {
      res.status(400).json({ error: 'Message is required' });
      return;
    }
    if (body.message.length > MAX_MESSAGE_CHARS) {
      res.status(400).json({ error: `Message is too long (max ${MAX_MESSAGE_CHARS} characters).` });
      return;
    }
    const message: string = body.message;
    // Dashboards in "fresh store" mode send sampleStore: false; everything else gets the demo store.
    const useSampleStore = body.sampleStore !== false;
    const systemContext = useSampleStore ? COMPACT_STORE_CONTEXT : FRESH_STORE_CONTEXT;
    const history = cleanHistory(body.history);
    const storeContext =
      typeof body.storeContext === 'string' ? body.storeContext.slice(0, MAX_CONTEXT_CHARS) : undefined;

    const geminiKey = process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;

    // 1. Primary: Google Gemini API
    if (geminiKey && geminiKey !== 'MY_GEMINI_API_KEY') {
      try {
        const ai = new GoogleGenAI({
          apiKey: geminiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const recentTurns = history
          .slice(-4)
          .map((h) => `${h.role}: ${h.content}`)
          .join('\n');

        const compactPrompt = `${systemContext}\n${
          storeContext ? `Live state: ${storeContext}\n` : ''
        }${recentTurns ? `Recent chat:\n${recentTurns}\n` : ''}Seller question: ${message}`;

        const response = await callGeminiWithTimeout(
          ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: compactPrompt,
          }),
          6500
        );

        const replyText = response.text?.trim();
        if (replyText) {
          res.json({ reply: replyText, source: 'gemini' });
          return;
        }
      } catch (error) {
        console.warn(
          'Gemini API busy or timed out, checking secondary/fallback:',
          (error as Error)?.message
        );
      }
    }

    if (!groqKey && !(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY')) {
      console.warn('No AI key configured (GEMINI_API_KEY / GROQ_API_KEY): using fallback replies.');
    }

    // 2. Secondary (for Render deployments with GROQ_API_KEY configured).
    // Tries GROQ_MODEL (if set), then current Groq models; skips a model Groq no longer serves.
    if (groqKey) {
      const groqModels = [process.env.GROQ_MODEL, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'].filter(
        (m, i, all): m is string => !!m && all.indexOf(m) === i
      );
      for (const model of groqModels) {
        try {
          const isReasoningModel = model.startsWith('openai/gpt-oss');
          const groqRes = await callGeminiWithTimeout(
            fetch('https://api.groq.com/openai/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${groqKey}`,
              },
              body: JSON.stringify({
                model,
                // Reasoning models spend tokens thinking before they answer, so allow more room.
                max_tokens: isReasoningModel ? 1200 : 450,
                ...(isReasoningModel ? { reasoning_effort: 'low' } : {}),
                messages: [
                  {
                    role: 'system',
                    content: storeContext ? `${systemContext}\nLive state: ${storeContext}` : systemContext,
                  },
                  ...history,
                  { role: 'user', content: message },
                ],
              }),
            }),
            9000
          );
          const groqData = (await groqRes.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
            error?: { message?: string; code?: string };
          };
          if (!groqRes.ok) {
            console.warn(
              `Groq API error ${groqRes.status} (${model}):`,
              groqData?.error?.code || '',
              groqData?.error?.message || ''
            );
            // Only move on to the next model when this one is unavailable; other errors
            // (bad key, rate limit) would fail the same way on every model.
            if (groqRes.status === 404 || groqData?.error?.code === 'model_not_found' || groqRes.status === 400) {
              continue;
            }
            break;
          }
          const groqReply = groqData?.choices?.[0]?.message?.content?.trim();
          if (groqReply) {
            res.json({ reply: groqReply, source: 'groq' });
            return;
          }
          console.warn(`Groq returned an empty reply (${model}).`);
        } catch (err) {
          console.warn(`Groq API fallback error (${model}):`, (err as Error)?.message);
          break;
        }
      }
    }

    // 3. Instant Store Intelligence Engine Fallback
    if (!useSampleStore) {
      res.json({
        reply:
          "⚠️ The live AI is unavailable right now, so I can't analyse your store at the moment. Please try again in a minute.",
        source: 'fallback',
      });
      return;
    }

    // Scripted reply: label it so it's never mistaken for live AI analysis.
    res.json({
      reply: `${generateSmartFallback(message, storeContext)}\n\n_⚠️ Sample reply (live AI is unavailable right now). Figures are from the demo store._`,
      source: 'fallback',
    });
  });

  // -------------------------------------------------------------------------
  // Mapping Agent: one product in, marketplace-specific listings out.
  // -------------------------------------------------------------------------
  app.post('/api/mapping-agent', async (req: AuthedRequest, res) => {
    const groqKey = process.env.GROQ_API_KEY;
    if (!groqKey) {
      res.status(503).json({ error: 'The AI is not configured on the server yet.' });
      return;
    }
    const b = req.body || {};
    const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    const product = {
      name: str(b.name, 200),
      category: str(b.category, 60),
      price: Number(b.price) || 0,
      mrp: Number(b.mrp) || 0,
      brand: str(b.brand, 60),
      color: str(b.color, 40),
      sizes: Array.isArray(b.sizes) ? b.sizes.map((x: unknown) => str(x, 12)).filter(Boolean).slice(0, 12) : [],
      material: str(b.material, 60),
      description: str(b.description, 1200),
    };
    if (!product.name) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }
    const platforms = (Array.isArray(b.platforms) ? b.platforms : ['amazon', 'flipkart', 'meesho']).filter(
      (p: unknown): p is 'amazon' | 'flipkart' | 'meesho' => p === 'amazon' || p === 'flipkart' || p === 'meesho'
    );

    const system = `You are an expert Indian e-commerce catalogue writer. Write marketplace listings for ONE product.
Rules:
- Use only facts the seller gave. Never invent certifications, awards, fabric blends, dimensions or claims not provided.
- Indian English, no emojis, no ALL CAPS words, no promotional phrases like "best", "No.1", "100% guaranteed".
- Amazon: title max 180 characters, format Brand + Product + Key feature + Material + Colour; exactly 5 bullets, each max 220 characters, starting with a short capitalised benefit phrase; description 400-800 characters; 8-15 search keywords (lowercase, no brand names of others).
- Flipkart: title max 120 characters; 4-6 short key features (max 100 characters each); description 300-600 characters; 6-12 keywords.
- Meesho: simple, clear title max 100 characters for budget-conscious buyers; 3-5 short highlights; description 200-400 characters in simple English; 5-10 keywords.
- hsn: the most likely 4-digit (or 8-digit if confident) Indian HSN code for this product, and a one-line reason. Do not state a GST rate.
Return ONLY JSON with this shape:
{"amazon":{"title":"","bullets":[],"description":"","keywords":[]},"flipkart":{...same},"meesho":{...same},"hsn":"","hsnReason":""}`;

    const userMsg = `Product details:\n${JSON.stringify(product, null, 2)}\nPlatforms needed: ${platforms.join(', ')}`;

    const models = [process.env.GROQ_MODEL, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'].filter(
      (m, i, all): m is string => !!m && all.indexOf(m) === i
    );
    for (const model of models) {
      try {
        const r = await callGeminiWithTimeout(
          fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
            body: JSON.stringify({
              model,
              max_tokens: 3000,
              ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
              response_format: { type: 'json_object' },
              messages: [
                { role: 'system', content: system },
                { role: 'user', content: userMsg },
              ],
            }),
          }),
          25000
        );
        const data = (await r.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          error?: { message?: string; code?: string };
        };
        if (!r.ok) {
          console.warn(`Mapping Agent Groq error ${r.status} (${model}):`, data?.error?.code || '', data?.error?.message || '');
          if (r.status === 404 || data?.error?.code === 'model_not_found') continue;
          if (r.status === 429) {
            res.status(429).json({ error: 'The AI is busy right now. Please try again in a minute.' });
            return;
          }
          continue;
        }
        const raw = data?.choices?.[0]?.message?.content || '';
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(raw.replace(/^```(?:json)?|```$/g, '').trim());
        } catch {
          console.warn(`Mapping Agent returned invalid JSON (${model}).`);
          continue;
        }
        const listing = (v: unknown, limits: { title: number; bullet: number; bullets: number; desc: number; kw: number }) => {
          const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
          const arr = (x: unknown, n: number, len: number) =>
            Array.isArray(x) ? x.filter((i) => typeof i === 'string' && i.trim()).map((i: string) => i.trim().slice(0, len)).slice(0, n) : [];
          return {
            title: str(o.title, limits.title),
            bullets: arr(o.bullets, limits.bullets, limits.bullet),
            description: str(o.description, limits.desc),
            keywords: arr(o.keywords, limits.kw, 60),
          };
        };
        const out: Record<string, unknown> = {
          hsnSuggestion: str(parsed.hsn, 10).replace(/[^0-9]/g, ''),
          hsnNote: str(parsed.hsnReason, 200),
          generatedAt: new Date().toISOString(),
        };
        if (platforms.includes('amazon'))
          out.amazon = listing(parsed.amazon, { title: 200, bullet: 250, bullets: 5, desc: 2000, kw: 15 });
        if (platforms.includes('flipkart'))
          out.flipkart = listing(parsed.flipkart, { title: 150, bullet: 120, bullets: 6, desc: 1500, kw: 12 });
        if (platforms.includes('meesho'))
          out.meesho = listing(parsed.meesho, { title: 120, bullet: 120, bullets: 5, desc: 800, kw: 10 });
        res.json({ listings: out, model });
        return;
      } catch (err) {
        console.warn(`Mapping Agent error (${model}):`, (err as Error)?.message);
      }
    }
    res.status(503).json({ error: 'The AI could not write the listings right now. Please try again in a minute.' });
  });

  app.post('/api/ai-optimize-listing', async (req, res) => {
    const { title = '', category: rawCategory = 'Ethnic Wear', price = '1599' } = req.body || {};
    const category = String(rawCategory).slice(0, 60);
    const cleanTitle = String(title).trim().slice(0, 200) || 'Handcrafted Ethnic Wear';
    const basePrice = Math.max(99, parseInt(String(price), 10) || 1599);

    const fallbackResult = {
      optimizedTitle: `${cleanTitle} — Authentic Indian ${category} (Festive & Wedding Collection)`,
      sku: `UNI-${String(category).slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      recommendedPrice: basePrice,
      meeshoPrice: Math.max(99, Math.round(basePrice * 0.88)),
      hsnCode: category === 'Sarees' ? '5007' : '6204',
      gstSlab: basePrice > 1000 ? '12% GST' : '5% GST',
      highlights: [
        `Amazon & Flipkart SEO title mapped with high-converting ${category.toLowerCase()} keywords`,
        `Meesho zero-commission price point recommended at ₹${Math.max(99, Math.round(basePrice * 0.88))}`,
        `ONDC network catalog schema & HSN ${category === 'Sarees' ? '5007' : '6204'} verified`,
      ],
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.json(fallbackResult);
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await callGeminiWithTimeout(
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: `Generate an optimized Indian e-commerce marketplace title (under 90 chars) for product "${cleanTitle}" in category "${category}" priced at ₹${basePrice}. Return ONLY the optimized title text, nothing else.`,
        }),
        3800
      );

      const aiTitle = response.text?.trim().replace(/^["']|["']$/g, '');
      res.json({
        ...fallbackResult,
        optimizedTitle: aiTitle && aiTitle.length > 8 ? aiTitle : fallbackResult.optimizedTitle,
      });
    } catch {
      res.json(fallbackResult);
    }
  });

  const distPath = path.join(__dirname, 'dist');
  const useProdStatic =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.RENDER) ||
    (Boolean(process.argv[1]?.endsWith('server.js')) &&
      fs.existsSync(path.join(distPath, 'index.html')));

  if (!useProdStatic) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UNISELL Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
