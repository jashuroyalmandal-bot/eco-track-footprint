import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  calculateEnergyEmissionLocal,
  calculateFoodEmissionLocal,
  calculateTransportEmissionLocal,
  ELECTRICITY_GRID_FACTORS,
  FOOD_PRESETS,
  FUEL_ENERGY_FACTORS,
  TRANSPORT_FACTORS,
} from './src/shared/emissionFactors.ts';
import type {
  AIRecommendationPayload,
  EnergyType,
  FoodCategory,
  FuelType,
  RegionCode,
  TransportType,
} from './src/shared/carbonTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '512kb' }));

const VALID_TRANSPORT: TransportType[] = [
  'Car',
  'Bike',
  'Bus',
  'Train',
  'Electric Vehicle',
  'Walking',
];
const VALID_FUEL: FuelType[] = ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'None'];
const VALID_FOOD: FoodCategory[] = ['Vegetarian', 'Vegan', 'Dairy', 'Meat', 'Seafood'];
const VALID_ENERGY: EnergyType[] = ['Electricity', 'LPG', 'Natural Gas'];
const VALID_REGIONS: RegionCode[] = ['US', 'EU', 'UK', 'IN', 'GLOBAL'];

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'ecotrack-api',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    carbonInterfaceConfigured: Boolean(process.env.CARBON_INTERFACE_API_KEY),
  });
});

app.get('/api/emission-factors', (_req, res) => {
  res.json({
    transportation: TRANSPORT_FACTORS,
    food: FOOD_PRESETS,
    electricityGrid: ELECTRICITY_GRID_FACTORS,
    householdFuels: FUEL_ENERGY_FACTORS,
    note: 'Emission factors are illustrative academic/industry reference values (DEFRA, EPA eGRID, IPCC, Poore & Nemecek).',
  });
});

async function tryCarbonInterfaceElectricity(
  kwh: number,
  region: RegionCode
): Promise<{ co2eKg: number; factor: number; source: string } | null> {
  const apiKey = process.env.CARBON_INTERFACE_API_KEY;
  if (!apiKey) return null;

  const countryMap: Record<RegionCode, string> = {
    US: 'us',
    UK: 'gb',
    EU: 'de',
    IN: 'us',
    GLOBAL: 'us',
  };
  if (region === 'IN' || region === 'GLOBAL') return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch('https://www.carboninterface.com/api/v1/estimates', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'electricity',
        electricity_unit: 'kwh',
        electricity_value: kwh,
        country: countryMap[region],
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      data?: { attributes?: { carbon_kg?: number } };
    };
    const carbonKg = json?.data?.attributes?.carbon_kg;
    if (typeof carbonKg === 'number' && Number.isFinite(carbonKg) && kwh > 0) {
      return {
        co2eKg: Number(carbonKg.toFixed(3)),
        factor: Number((carbonKg / kwh).toFixed(4)),
        source: `Carbon Interface API (${countryMap[region].toUpperCase()} Grid)`,
      };
    }
    return null;
  } catch {
    return null;
  }
}

app.post('/api/emissions/calculate', async (req, res) => {
  try {
    const body = req.body ?? {};
    const domain = body.domain;

    if (domain === 'transportation') {
      const transportType = body.transportType as TransportType;
      const fuelType = body.fuelType as FuelType;
      const distanceKm = Number(body.distanceKm);

      if (
        !VALID_TRANSPORT.includes(transportType) ||
        !VALID_FUEL.includes(fuelType) ||
        !Number.isFinite(distanceKm) ||
        distanceKm <= 0 ||
        distanceKm > 50000
      ) {
        res.status(400).json({ error: 'Invalid transportation parameters.' });
        return;
      }

      const result = calculateTransportEmissionLocal(transportType, fuelType, distanceKm);
      res.json(result);
      return;
    }

    if (domain === 'food') {
      const category = body.category as FoodCategory;
      const foodItem = typeof body.foodItem === 'string' ? body.foodItem.trim() : '';
      const quantityKg = Number(body.quantityKg);

      if (
        !VALID_FOOD.includes(category) ||
        foodItem.length < 1 ||
        foodItem.length > 80 ||
        !Number.isFinite(quantityKg) ||
        quantityKg <= 0 ||
        quantityKg > 500
      ) {
        res.status(400).json({ error: 'Invalid food consumption parameters.' });
        return;
      }

      const result = calculateFoodEmissionLocal(category, foodItem, quantityKg);
      res.json(result);
      return;
    }

    if (domain === 'energy') {
      const energyType = body.energyType as EnergyType;
      const quantity = Number(body.quantity);
      const region = (body.region as RegionCode) || 'US';

      if (
        !VALID_ENERGY.includes(energyType) ||
        !VALID_REGIONS.includes(region) ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        quantity > 100000
      ) {
        res.status(400).json({ error: 'Invalid household energy parameters.' });
        return;
      }

      if (energyType === 'Electricity') {
        const remote = await tryCarbonInterfaceElectricity(quantity, region);
        if (remote) {
          res.json({
            emissionFactor: remote.factor,
            co2eKg: remote.co2eKg,
            calculationSource: remote.source,
            assumptions: `Live Carbon Interface API estimate for ${quantity} kWh in ${region}.`,
            unitLabel: 'kg CO2e/kWh',
          });
          return;
        }
      }

      const result = calculateEnergyEmissionLocal(energyType, quantity, region);
      res.json(result);
      return;
    }

    res.status(400).json({ error: 'Unsupported emission domain.' });
  } catch (err) {
    console.error('Emission calculation error:', err);
    res.status(500).json({ error: 'Failed to calculate carbon emissions.' });
  }
});

app.post('/api/recommendations/generate', async (req, res) => {
  try {
    const body = req.body ?? {};
    const stats = body.stats;
    if (!stats || typeof stats !== 'object') {
      res.status(400).json({ error: 'Missing emission telemetry summary for analysis.' });
      return;
    }

    const totalTodayKg = Number(stats.totalTodayKg ?? 0);
    const totalWeeklyKg = Number(stats.totalWeeklyKg ?? 0);
    const totalMonthlyKg = Number(stats.totalMonthlyKg ?? 0);
    const dailyBudgetKg = Number(stats.dailyBudgetKg ?? 12);
    const monthlyBudgetKg = Number(stats.monthlyBudgetKg ?? 320);
    const region = typeof stats.region === 'string' ? stats.region.slice(0, 20) : 'US';
    const breakdown = stats.breakdown ?? { Transportation: 0, Food: 0, Energy: 0 };
    const recentHighlights = Array.isArray(stats.recentHighlights)
      ? stats.recentHighlights.slice(0, 12).map((h: unknown) => String(h).slice(0, 140))
      : [];

    const prompt = [
      `Analyze the user's verified personal carbon footprint telemetry:`,
      `- Region: ${region}`,
      `- Today's CO2e: ${totalTodayKg.toFixed(2)} kg (Daily budget: ${dailyBudgetKg.toFixed(1)} kg)`,
      `- 7-Day CO2e: ${totalWeeklyKg.toFixed(2)} kg`,
      `- 30-Day CO2e: ${totalMonthlyKg.toFixed(2)} kg (Monthly budget: ${monthlyBudgetKg.toFixed(1)} kg)`,
      `- Category Breakdown (30-Day): Transportation=${Number(breakdown.Transportation ?? 0).toFixed(2)} kg, Food=${Number(breakdown.Food ?? 0).toFixed(2)} kg, Energy=${Number(breakdown.Energy ?? 0).toFixed(2)} kg`,
      `- Recent logged activities:`,
      ...(recentHighlights.length > 0
        ? recentHighlights.map((item: string) => `  * ${item}`)
        : ['  * No recent activity entries logged yet.']),
      ``,
      `Requirements:`,
      `1. Ground every observation strictly in the numbers above; do NOT fabricate emission numbers that are not in the telemetry.`,
      `2. Identify the largest source of carbon emissions among Transportation, Food, or Energy.`,
      `3. Provide 5 practical, personalized sustainability recommendations with realistic estimated weekly kg CO2e savings.`,
      `4. Include a concise 3-step weekly carbon reduction plan.`,
    ].join('\n');

    if (!aiClient) {
      res.status(503).json({
        error:
          'AI recommendation engine is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const interaction = await aiClient.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      system_instruction:
        'You are an expert sustainability advisor for EcoTrack. Return crisp, practical, evidence-grounded recommendations tailored strictly to the provided user footprint data. Keep titles under 100 chars, rationales under 450 chars, and each action step under 140 chars.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: '2-sentence grounded summary of user footprint.' },
            highEmissionSource: {
              type: 'string',
              description: 'Primary emission driver identified from the data.',
            },
            weeklyPlan: {
              type: 'array',
              items: { type: 'string' },
              description: '3 concrete weekly reduction plan milestones.',
            },
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  category: {
                    type: 'string',
                    enum: ['Transportation', 'Food', 'Energy', 'Lifestyle'],
                  },
                  priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                  estimatedSavingsKg: { type: 'number' },
                  rationale: { type: 'string' },
                  actionSteps: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: [
                  'title',
                  'category',
                  'priority',
                  'estimatedSavingsKg',
                  'rationale',
                  'actionSteps',
                ],
              },
            },
          },
          required: ['summary', 'highEmissionSource', 'weeklyPlan', 'recommendations'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'AI engine returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText) as AIRecommendationPayload;
    res.json(parsed);
  } catch (err) {
    console.error('AI recommendation error:', err);
    const message = err instanceof Error ? err.message : 'Failed to generate AI recommendations.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const body = req.body ?? {};
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const stats = body.stats && typeof body.stats === 'object' ? body.stats : null;

    if (messages.length === 0 || messages.length > 20) {
      res.status(400).json({ error: 'Invalid chat message history.' });
      return;
    }

    const sanitizedHistory = messages
      .slice(-12)
      .map((m: unknown) => {
        const msg = m as { role?: unknown; content?: unknown };
        const role = msg.role === 'assistant' ? 'Assistant' : 'User';
        const content = typeof msg.content === 'string' ? msg.content.trim().slice(0, 1200) : '';
        return content ? `${role}: ${content}` : '';
      })
      .filter(Boolean);

    if (sanitizedHistory.length === 0) {
      res.status(400).json({ error: 'Message content cannot be empty.' });
      return;
    }

    if (!aiClient) {
      res.status(503).json({
        error: 'Sustainability assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    const telemetryBlock = stats
      ? [
          `User Footprint Snapshot:`,
          `- Region: ${String(stats.region ?? 'US').slice(0, 20)}`,
          `- Today: ${Number(stats.totalTodayKg ?? 0).toFixed(2)} kg CO2e (Daily Budget: ${Number(stats.dailyBudgetKg ?? 12).toFixed(1)} kg)`,
          `- 7-Day: ${Number(stats.totalWeeklyKg ?? 0).toFixed(2)} kg CO2e`,
          `- 30-Day: ${Number(stats.totalMonthlyKg ?? 0).toFixed(2)} kg CO2e (Monthly Budget: ${Number(stats.monthlyBudgetKg ?? 320).toFixed(1)} kg)`,
          `- 30-Day Breakdown: Transportation=${Number(stats.breakdown?.Transportation ?? 0).toFixed(2)} kg, Food=${Number(stats.breakdown?.Food ?? 0).toFixed(2)} kg, Energy=${Number(stats.breakdown?.Energy ?? 0).toFixed(2)} kg`,
        ].join('\n')
      : 'No personal footprint telemetry provided.';

    const interaction = await aiClient.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are the EcoTrack Sustainability Assistant. Answer questions concisely, warmly, and practically about personal carbon footprint reduction across transportation, food, and household energy. Ground every quantitative reference strictly in the provided User Footprint Snapshot or standard transparent emission-factor concepts—never invent or fabricate user log figures. Keep replies clear and scannable (under 180 words unless asked for detail).',
      input: `${telemetryBlock}\n\nConversation:\n${sanitizedHistory.join('\n')}\n\nAssistant:`,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'Assistant returned an empty response.' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    console.error('EcoTrack chat error:', err);
    const message = err instanceof Error ? err.message : 'Failed to process chat request.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoTrack server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
