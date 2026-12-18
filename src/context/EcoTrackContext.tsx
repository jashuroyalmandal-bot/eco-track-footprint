import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase.ts';
import type {
  Achievement,
  AIRecommendationPayload,
  BadgeKey,
  CarbonBudget,
  EmissionCalculationResult,
  EmissionRecord,
  EnergyLog,
  EnergyType,
  EnergyUnit,
  FoodCategory,
  FoodLog,
  FuelType,
  Recommendation,
  RegionCode,
  TransportationLog,
  TransportType,
  UserProfile,
} from '../shared/carbonTypes.ts';
import {
  BADGE_CATALOG,
  calculateEnergyEmissionLocal,
  calculateFoodEmissionLocal,
  calculateTransportEmissionLocal,
} from '../shared/emissionFactors.ts';
import {
  buildDemoEmissionRecords,
  DEMO_ACHIEVEMENTS,
  DEMO_BUDGET,
  DEMO_ENERGY_LOGS,
  DEMO_FOOD_LOGS,
  DEMO_PROFILE,
  DEMO_RECOMMENDATIONS,
  DEMO_TRANSPORT_LOGS,
} from '../data/demoData.ts';

export interface EcoMetrics {
  todayCo2Kg: number;
  weeklyCo2Kg: number;
  monthlyCo2Kg: number;
  reductionPct: number;
  impactScore: number;
  breakdown: {
    Transportation: number;
    Food: number;
    Energy: number;
  };
  dailyTrend: Array<{
    date: string;
    label: string;
    Transportation: number;
    Food: number;
    Energy: number;
    total: number;
    budget: number;
  }>;
  weeklyTrend: Array<{
    week: string;
    total: number;
    Transportation: number;
    Food: number;
    Energy: number;
  }>;
  monthlyComparison: Array<{
    month: string;
    emissions: number;
    budget: number;
  }>;
}

interface EcoTrackContextValue {
  authReady: boolean;
  user: User | null;
  isDemoMode: boolean;
  loadingData: boolean;
  profile: UserProfile;
  budget: CarbonBudget;
  transportLogs: TransportationLog[];
  foodLogs: FoodLog[];
  energyLogs: EnergyLog[];
  emissionRecords: EmissionRecord[];
  recommendations: Recommendation[];
  achievements: Achievement[];
  aiInsightSummary: {
    summary: string;
    highEmissionSource: string;
    weeklyPlan: string[];
  } | null;
  metrics: EcoMetrics;
  toast: { type: 'success' | 'error'; message: string } | null;
  dismissToast: () => void;
  showToast: (type: 'success' | 'error', message: string) => void;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  enterDemoMode: () => void;
  logTransportation: (input: {
    transportType: TransportType;
    fuelType: FuelType;
    distanceKm: number;
    date: string;
    notes?: string;
  }) => Promise<void>;
  logFood: (input: {
    category: FoodCategory;
    foodItem: string;
    quantityKg: number;
    servings: number;
    date: string;
  }) => Promise<void>;
  logEnergy: (input: {
    energyType: EnergyType;
    quantity: number;
    unit: EnergyUnit;
    region: RegionCode;
    date: string;
  }) => Promise<void>;
  deleteActivityRecord: (record: EmissionRecord) => Promise<void>;
  updateBudget: (input: {
    dailyBudgetKg: number;
    monthlyBudgetKg: number;
    reductionTargetPct: number;
    warningThresholdPct: number;
  }) => Promise<void>;
  updateProfile: (input: {
    displayName: string;
    locationRegion: RegionCode;
    sustainabilityGoal: string;
    householdSize: number;
  }) => Promise<void>;
  generateAIRecommendations: () => Promise<void>;
  toggleSaveRecommendation: (recId: string) => Promise<void>;
  deleteRecommendation: (recId: string) => Promise<void>;
  loadSampleCloudData: () => Promise<void>;
}

const EcoTrackContext = createContext<EcoTrackContextValue | null>(null);

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(baseISO: string, delta: number): string {
  const d = new Date(`${baseISO}T00:00:00`);
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function EcoTrackProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [loadingData, setLoadingData] = useState(false);

  const [profile, setProfile] = useState<UserProfile>(DEMO_PROFILE);
  const [budget, setBudget] = useState<CarbonBudget>(DEMO_BUDGET);
  const [transportLogs, setTransportLogs] = useState<TransportationLog[]>(DEMO_TRANSPORT_LOGS);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>(DEMO_FOOD_LOGS);
  const [energyLogs, setEnergyLogs] = useState<EnergyLog[]>(DEMO_ENERGY_LOGS);
  const [emissionRecords, setEmissionRecords] = useState<EmissionRecord[]>(() =>
    buildDemoEmissionRecords()
  );
  const [recommendations, setRecommendations] = useState<Recommendation[]>(DEMO_RECOMMENDATIONS);
  const [achievements, setAchievements] = useState<Achievement[]>(DEMO_ACHIEVEMENTS);
  const [aiInsightSummary, setAiInsightSummary] = useState<{
    summary: string;
    highEmissionSource: string;
    weeklyPlan: string[];
  } | null>({
    summary:
      'In this demo profile, regional car travel and a single beef meal drove 42% of weekly emissions while electric rail and plant-forward meals kept 5 days under budget.',
    highEmissionSource: 'Transportation (Petrol Car) & Red Meat',
    weeklyPlan: [
      'Replace regional petrol car trips with electric commuter rail where available.',
      'Substitute one high-impact meat meal per week with legumes or plant protein.',
      'Keep daily home electricity usage under 8.5 kWh via off-peak appliance scheduling.',
    ],
  });

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadCloudData = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    setLoadingData(true);
    try {
      // 1. Load or bootstrap profile
      const profileRef = doc(db, 'users', uid);
      let loadedProfile: UserProfile | null = null;
      try {
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          loadedProfile = snap.data() as UserProfile;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      if (!loadedProfile) {
        const newProfile: UserProfile = {
          userId: uid,
          displayName: (firebaseUser.displayName || 'EcoTrack User').slice(0, 100),
          email: (firebaseUser.email || 'user@ecotrack.app').slice(0, 200),
          photoUrl: (firebaseUser.photoURL || '/src/assets/images/ecotrack_profile_avatar_1797578247589.jpg').slice(0, 500),
          locationRegion: 'US',
          sustainabilityGoal: 'Track daily emissions and cut personal carbon intensity by 15%.',
          householdSize: 1,
        };
        try {
          await setDoc(profileRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          loadedProfile = newProfile;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
      }
      setProfile(loadedProfile);

      // 2. Load or bootstrap budget
      const budgetRef = doc(db, 'carbon_budgets', uid);
      let loadedBudget: CarbonBudget | null = null;
      try {
        const bSnap = await getDoc(budgetRef);
        if (bSnap.exists()) {
          loadedBudget = bSnap.data() as CarbonBudget;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `carbon_budgets/${uid}`);
      }

      if (!loadedBudget) {
        const defaultBudget: CarbonBudget = {
          userId: uid,
          dailyBudgetKg: 12,
          monthlyBudgetKg: 320,
          reductionTargetPct: 15,
          warningThresholdPct: 80,
        };
        try {
          await setDoc(budgetRef, {
            ...defaultBudget,
            updatedAt: serverTimestamp(),
          });
          loadedBudget = defaultBudget;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `carbon_budgets/${uid}`);
        }
      }
      setBudget(loadedBudget);

      // 3. Load bounded collections scoped by userId
      const loadCollection = async <T extends { id: string }>(colName: string): Promise<T[]> => {
        try {
          const q = query(collection(db, colName), where('userId', '==', uid), limit(150));
          const snap = await getDocs(q);
          return snap.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id } as T));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, colName);
        }
      };

      const [tr, fd, en, er, recs, achs] = await Promise.all([
        loadCollection<TransportationLog>('transportation'),
        loadCollection<FoodLog>('food_logs'),
        loadCollection<EnergyLog>('energy_logs'),
        loadCollection<EmissionRecord>('emission_records'),
        loadCollection<Recommendation>('recommendations'),
        loadCollection<Achievement>('achievements'),
      ]);

      setTransportLogs(tr.sort((a, b) => b.date.localeCompare(a.date)));
      setFoodLogs(fd.sort((a, b) => b.date.localeCompare(a.date)));
      setEnergyLogs(en.sort((a, b) => b.date.localeCompare(a.date)));
      setEmissionRecords(er.sort((a, b) => b.date.localeCompare(a.date)));
      setRecommendations(recs);
      setAchievements(achs);
      setAiInsightSummary(null);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setIsDemoMode(false);
        loadCloudData(firebaseUser).catch((err) => {
          showToast('error', err instanceof Error ? err.message : 'Failed to load cloud data.');
        });
      } else {
        setIsDemoMode(true);
        setProfile(DEMO_PROFILE);
        setBudget(DEMO_BUDGET);
        setTransportLogs(DEMO_TRANSPORT_LOGS);
        setFoodLogs(DEMO_FOOD_LOGS);
        setEnergyLogs(DEMO_ENERGY_LOGS);
        setEmissionRecords(buildDemoEmissionRecords());
        setRecommendations(DEMO_RECOMMENDATIONS);
        setAchievements(DEMO_ACHIEVEMENTS);
      }
    });
    return unsub;
  }, [loadCloudData, showToast]);

  const evaluateAndUnlockAchievements = useCallback(
    async (
      nextTransport: TransportationLog[],
      nextFood: FoodLog[],
      nextRecords: EmissionRecord[],
      activeBudget: CarbonBudget,
      activeAchievements: Achievement[],
      uid: string | null
    ) => {
      const unlockedKeys = new Set(activeAchievements.map((a) => a.badgeKey));
      const totalLogs = nextRecords.length;
      const zeroEmitTrips = nextTransport.filter(
        (t) => t.transportType === 'Walking' || t.transportType === 'Bike'
      ).length;

      const dailyTotals = new Map<string, number>();
      const dailyFossilTransport = new Map<string, number>();
      for (const rec of nextRecords) {
        dailyTotals.set(rec.date, (dailyTotals.get(rec.date) ?? 0) + rec.co2eKg);
      }
      for (const t of nextTransport) {
        if (t.co2eKg > 0) {
          dailyFossilTransport.set(t.date, (dailyFossilTransport.get(t.date) ?? 0) + t.co2eKg);
        }
      }

      const daysUnderBudget = Array.from(dailyTotals.values()).filter(
        (total) => total <= activeBudget.dailyBudgetKg
      ).length;

      const plantMeals = nextFood.filter(
        (f) => f.category === 'Vegan' || f.category === 'Vegetarian'
      ).length;
      const plantRatio = nextFood.length > 0 ? plantMeals / nextFood.length : 0;

      const hasZeroCarbonDay = Array.from(dailyTotals.entries()).some(
        ([date, total]) => (dailyFossilTransport.get(date) ?? 0) === 0 && total <= 2.0
      );

      const candidates: Array<{ key: BadgeKey; met: boolean; metric: string }> = [
        {
          key: 'green_beginner',
          met: totalLogs >= 3,
          metric: `${totalLogs} verified activity logs`,
        },
        {
          key: 'eco_warrior',
          met: zeroEmitTrips >= 5,
          metric: `${zeroEmitTrips} walking/cycling trips`,
        },
        {
          key: 'carbon_saver',
          met: daysUnderBudget >= 3,
          metric: `${daysUnderBudget} logged days under ${activeBudget.dailyBudgetKg} kg budget`,
        },
        {
          key: 'sustainable_champion',
          met: totalLogs >= 10 && plantRatio >= 0.5,
          metric: `${totalLogs} logs & ${Math.round(plantRatio * 100)}% plant-forward meals`,
        },
        {
          key: 'zero_carbon_day',
          met: hasZeroCarbonDay,
          metric: `Logged low-impact day <= 2.0 kg CO2e with zero fossil transit`,
        },
      ];

      const newlyUnlocked: Achievement[] = [];
      for (const c of candidates) {
        if (c.met && !unlockedKeys.has(c.key)) {
          const meta = BADGE_CATALOG.find((b) => b.badgeKey === c.key)!;
          const achievementId = `${uid ?? 'demo_user'}_${c.key}`;
          const item: Achievement = {
            id: achievementId,
            userId: uid ?? 'demo_user',
            badgeKey: c.key,
            title: meta.title,
            description: meta.description,
            verifiedMetric: c.metric.slice(0, 140),
          };
          if (uid) {
            try {
              await setDoc(doc(db, 'achievements', achievementId), {
                ...item,
                unlockedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, `achievements/${achievementId}`);
            }
          }
          newlyUnlocked.push(item);
        }
      }

      if (newlyUnlocked.length > 0) {
        setAchievements((prev) => [...prev, ...newlyUnlocked]);
        showToast('success', `Achievement unlocked: ${newlyUnlocked.map((b) => b.title).join(', ')}`);
      }
    },
    [showToast]
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('success', 'Signed in with Google. Syncing your Firestore carbon ledger.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      showToast('error', msg);
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      setIsDemoMode(true);
      showToast('success', 'Signed out cleanly. Viewing Demo Dataset.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Sign-out failed.');
    }
  }, [showToast]);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
  }, []);

  const calculateOnServerOrLocal = useCallback(
    async (
      payload: Record<string, unknown>,
      fallback: () => EmissionCalculationResult
    ): Promise<EmissionCalculationResult> => {
      try {
        const resp = await fetch('/api/emissions/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!resp.ok) {
          return fallback();
        }
        return (await resp.json()) as EmissionCalculationResult;
      } catch {
        return fallback();
      }
    },
    []
  );

  const logTransportation = useCallback(
    async (input: {
      transportType: TransportType;
      fuelType: FuelType;
      distanceKm: number;
      date: string;
      notes?: string;
    }) => {
      const calc = await calculateOnServerOrLocal(
        { domain: 'transportation', ...input },
        () => calculateTransportEmissionLocal(input.transportType, input.fuelType, input.distanceKm)
      );

      const uid = user?.uid ?? 'demo_user';
      const id = makeId('tr');
      const recId = makeId('rec');

      const logItem: TransportationLog = {
        id,
        userId: uid,
        transportType: input.transportType,
        fuelType: input.fuelType,
        distanceKm: Number(input.distanceKm),
        date: input.date,
        emissionFactor: calc.emissionFactor,
        co2eKg: calc.co2eKg,
        calculationSource: calc.calculationSource.slice(0, 120),
        assumptions: calc.assumptions.slice(0, 300),
        ...(input.notes?.trim() ? { notes: input.notes.trim().slice(0, 240) } : {}),
      };

      const ledgerItem: EmissionRecord = {
        id: recId,
        userId: uid,
        category: 'Transportation',
        title: `${input.transportType} (${input.distanceKm} km)`.slice(0, 120),
        date: input.date,
        co2eKg: calc.co2eKg,
        emissionFactor: calc.emissionFactor,
        calculationSource: calc.calculationSource.slice(0, 120),
        sourceLogId: id,
      };

      if (user) {
        try {
          const batch = writeBatch(db);
          const { id: _tid, ...tPayload } = logItem;
          const { id: _rid, ...rPayload } = ledgerItem;
          batch.set(doc(db, 'transportation', id), {
            ...tPayload,
            createdAt: serverTimestamp(),
          });
          batch.set(doc(db, 'emission_records', recId), {
            ...rPayload,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `transportation/${id}`);
        }
      }

      const nextTransport = [logItem, ...transportLogs].sort((a, b) => b.date.localeCompare(a.date));
      const nextRecords = [ledgerItem, ...emissionRecords].sort((a, b) => b.date.localeCompare(a.date));
      setTransportLogs(nextTransport);
      setEmissionRecords(nextRecords);
      showToast('success', `Logged ${input.transportType}: ${calc.co2eKg.toFixed(2)} kg CO₂e`);

      await evaluateAndUnlockAchievements(
        nextTransport,
        foodLogs,
        nextRecords,
        budget,
        achievements,
        user?.uid ?? null
      );
    },
    [
      achievements,
      budget,
      calculateOnServerOrLocal,
      emissionRecords,
      evaluateAndUnlockAchievements,
      foodLogs,
      showToast,
      transportLogs,
      user,
    ]
  );

  const logFood = useCallback(
    async (input: {
      category: FoodCategory;
      foodItem: string;
      quantityKg: number;
      servings: number;
      date: string;
    }) => {
      const cleanItem = input.foodItem.trim().slice(0, 80);
      const calc = await calculateOnServerOrLocal(
        { domain: 'food', category: input.category, foodItem: cleanItem, quantityKg: input.quantityKg },
        () => calculateFoodEmissionLocal(input.category, cleanItem, input.quantityKg)
      );

      const uid = user?.uid ?? 'demo_user';
      const id = makeId('fd');
      const recId = makeId('rec');

      const logItem: FoodLog = {
        id,
        userId: uid,
        category: input.category,
        foodItem: cleanItem,
        quantityKg: Number(input.quantityKg),
        servings: Number(input.servings),
        date: input.date,
        emissionFactor: calc.emissionFactor,
        co2eKg: calc.co2eKg,
        calculationSource: calc.calculationSource.slice(0, 120),
        assumptions: calc.assumptions.slice(0, 300),
      };

      const ledgerItem: EmissionRecord = {
        id: recId,
        userId: uid,
        category: 'Food',
        title: `${cleanItem} (${input.category})`.slice(0, 120),
        date: input.date,
        co2eKg: calc.co2eKg,
        emissionFactor: calc.emissionFactor,
        calculationSource: calc.calculationSource.slice(0, 120),
        sourceLogId: id,
      };

      if (user) {
        try {
          const batch = writeBatch(db);
          const { id: _fid, ...fPayload } = logItem;
          const { id: _rid, ...rPayload } = ledgerItem;
          batch.set(doc(db, 'food_logs', id), {
            ...fPayload,
            createdAt: serverTimestamp(),
          });
          batch.set(doc(db, 'emission_records', recId), {
            ...rPayload,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `food_logs/${id}`);
        }
      }

      const nextFood = [logItem, ...foodLogs].sort((a, b) => b.date.localeCompare(a.date));
      const nextRecords = [ledgerItem, ...emissionRecords].sort((a, b) => b.date.localeCompare(a.date));
      setFoodLogs(nextFood);
      setEmissionRecords(nextRecords);
      showToast('success', `Logged ${cleanItem}: ${calc.co2eKg.toFixed(2)} kg CO₂e`);

      await evaluateAndUnlockAchievements(
        transportLogs,
        nextFood,
        nextRecords,
        budget,
        achievements,
        user?.uid ?? null
      );
    },
    [
      achievements,
      budget,
      calculateOnServerOrLocal,
      emissionRecords,
      evaluateAndUnlockAchievements,
      foodLogs,
      showToast,
      transportLogs,
      user,
    ]
  );

  const logEnergy = useCallback(
    async (input: {
      energyType: EnergyType;
      quantity: number;
      unit: EnergyUnit;
      region: RegionCode;
      date: string;
    }) => {
      const calc = await calculateOnServerOrLocal(
        { domain: 'energy', energyType: input.energyType, quantity: input.quantity, region: input.region },
        () => calculateEnergyEmissionLocal(input.energyType, input.quantity, input.region)
      );

      const uid = user?.uid ?? 'demo_user';
      const id = makeId('en');
      const recId = makeId('rec');

      const logItem: EnergyLog = {
        id,
        userId: uid,
        energyType: input.energyType,
        quantity: Number(input.quantity),
        unit: input.unit,
        region: input.region,
        date: input.date,
        emissionFactor: calc.emissionFactor,
        co2eKg: calc.co2eKg,
        calculationSource: calc.calculationSource.slice(0, 120),
        assumptions: calc.assumptions.slice(0, 300),
      };

      const ledgerItem: EmissionRecord = {
        id: recId,
        userId: uid,
        category: 'Energy',
        title: `${input.energyType} (${input.quantity} ${input.unit})`.slice(0, 120),
        date: input.date,
        co2eKg: calc.co2eKg,
        emissionFactor: calc.emissionFactor,
        calculationSource: calc.calculationSource.slice(0, 120),
        sourceLogId: id,
      };

      if (user) {
        try {
          const batch = writeBatch(db);
          const { id: _eid, ...ePayload } = logItem;
          const { id: _rid, ...rPayload } = ledgerItem;
          batch.set(doc(db, 'energy_logs', id), {
            ...ePayload,
            createdAt: serverTimestamp(),
          });
          batch.set(doc(db, 'emission_records', recId), {
            ...rPayload,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `energy_logs/${id}`);
        }
      }

      const nextEnergy = [logItem, ...energyLogs].sort((a, b) => b.date.localeCompare(a.date));
      const nextRecords = [ledgerItem, ...emissionRecords].sort((a, b) => b.date.localeCompare(a.date));
      setEnergyLogs(nextEnergy);
      setEmissionRecords(nextRecords);
      showToast('success', `Logged ${input.energyType}: ${calc.co2eKg.toFixed(2)} kg CO₂e`);

      await evaluateAndUnlockAchievements(
        transportLogs,
        foodLogs,
        nextRecords,
        budget,
        achievements,
        user?.uid ?? null
      );
    },
    [
      achievements,
      budget,
      calculateOnServerOrLocal,
      emissionRecords,
      energyLogs,
      evaluateAndUnlockAchievements,
      foodLogs,
      showToast,
      transportLogs,
      user,
    ]
  );

  const deleteActivityRecord = useCallback(
    async (record: EmissionRecord) => {
      const colMap: Record<EmissionRecord['category'], string> = {
        Transportation: 'transportation',
        Food: 'food_logs',
        Energy: 'energy_logs',
      };
      const sourceCol = colMap[record.category];

      if (user) {
        try {
          const batch = writeBatch(db);
          batch.delete(doc(db, 'emission_records', record.id));
          batch.delete(doc(db, sourceCol, record.sourceLogId));
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `emission_records/${record.id}`);
        }
      }

      setEmissionRecords((prev) => prev.filter((r) => r.id !== record.id));
      if (record.category === 'Transportation') {
        setTransportLogs((prev) => prev.filter((t) => t.id !== record.sourceLogId));
      } else if (record.category === 'Food') {
        setFoodLogs((prev) => prev.filter((f) => f.id !== record.sourceLogId));
      } else {
        setEnergyLogs((prev) => prev.filter((e) => e.id !== record.sourceLogId));
      }
      showToast('success', 'Activity removed from ledger.');
    },
    [showToast, user]
  );

  const updateBudget = useCallback(
    async (input: {
      dailyBudgetKg: number;
      monthlyBudgetKg: number;
      reductionTargetPct: number;
      warningThresholdPct: number;
    }) => {
      const uid = user?.uid ?? 'demo_user';
      const updated: CarbonBudget = {
        userId: uid,
        dailyBudgetKg: Math.max(1, Math.min(5000, Number(input.dailyBudgetKg))),
        monthlyBudgetKg: Math.max(10, Math.min(150000, Number(input.monthlyBudgetKg))),
        reductionTargetPct: Math.max(0, Math.min(100, Number(input.reductionTargetPct))),
        warningThresholdPct: Math.max(50, Math.min(100, Number(input.warningThresholdPct))),
      };

      if (user) {
        try {
          await setDoc(
            doc(db, 'carbon_budgets', uid),
            {
              ...updated,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `carbon_budgets/${uid}`);
        }
      }

      setBudget(updated);
      showToast('success', 'Carbon budget and alert thresholds updated.');
    },
    [showToast, user]
  );

  const updateProfile = useCallback(
    async (input: {
      displayName: string;
      locationRegion: RegionCode;
      sustainabilityGoal: string;
      householdSize: number;
    }) => {
      const uid = user?.uid ?? 'demo_user';
      const updated: UserProfile = {
        ...profile,
        userId: uid,
        displayName: input.displayName.trim().slice(0, 100) || profile.displayName,
        locationRegion: input.locationRegion,
        sustainabilityGoal: input.sustainabilityGoal.trim().slice(0, 280),
        householdSize: Math.max(1, Math.min(20, Math.round(Number(input.householdSize)))),
      };

      if (user) {
        try {
          await setDoc(
            doc(db, 'users', uid),
            {
              displayName: updated.displayName,
              locationRegion: updated.locationRegion,
              sustainabilityGoal: updated.sustainabilityGoal,
              householdSize: updated.householdSize,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
        }
      }

      setProfile(updated);
      showToast('success', 'Profile preferences saved.');
    },
    [profile, showToast, user]
  );

  const metrics: EcoMetrics = useMemo(() => {
    const today = todayISO();
    const weekStart = addDaysISO(today, -6);
    const monthStart = addDaysISO(today, -29);
    const prevWeekStart = addDaysISO(today, -13);

    let todayCo2Kg = 0;
    let weeklyCo2Kg = 0;
    let prevWeekCo2Kg = 0;
    let monthlyCo2Kg = 0;
    const breakdown = { Transportation: 0, Food: 0, Energy: 0 };

    const dayBuckets = new Map<
      string,
      { Transportation: number; Food: number; Energy: number; total: number }
    >();
    for (let i = 13; i >= 0; i--) {
      const d = addDaysISO(today, -i);
      dayBuckets.set(d, { Transportation: 0, Food: 0, Energy: 0, total: 0 });
    }

    for (const rec of emissionRecords) {
      if (rec.date === today) todayCo2Kg += rec.co2eKg;
      if (rec.date >= weekStart && rec.date <= today) weeklyCo2Kg += rec.co2eKg;
      if (rec.date >= prevWeekStart && rec.date < weekStart) prevWeekCo2Kg += rec.co2eKg;
      if (rec.date >= monthStart && rec.date <= today) {
        monthlyCo2Kg += rec.co2eKg;
        breakdown[rec.category] += rec.co2eKg;
      }

      const b = dayBuckets.get(rec.date);
      if (b) {
        b[rec.category] += rec.co2eKg;
        b.total += rec.co2eKg;
      }
    }

    const reductionPct =
      prevWeekCo2Kg > 0
        ? Number((((prevWeekCo2Kg - weeklyCo2Kg) / prevWeekCo2Kg) * 100).toFixed(1))
        : 0;

    // Transparent environmental impact score (0-100): derived from budget compliance & daily ratio
    const budgetRatio = budget.dailyBudgetKg > 0 ? todayCo2Kg / budget.dailyBudgetKg : 0;
    const rawScore =
      emissionRecords.length === 0
        ? 100
        : Math.max(15, Math.min(100, Math.round(100 - budgetRatio * 35)));

    const dailyTrend = Array.from(dayBuckets.entries()).map(([date, val]) => ({
      date,
      label: date.slice(5),
      Transportation: Number(val.Transportation.toFixed(2)),
      Food: Number(val.Food.toFixed(2)),
      Energy: Number(val.Energy.toFixed(2)),
      total: Number(val.total.toFixed(2)),
      budget: budget.dailyBudgetKg,
    }));

    const weeklyTrend = [
      { week: 'Week -3', total: 0, Transportation: 0, Food: 0, Energy: 0 },
      { week: 'Week -2', total: 0, Transportation: 0, Food: 0, Energy: 0 },
      { week: 'Last Week', total: 0, Transportation: 0, Food: 0, Energy: 0 },
      { week: 'This Week', total: 0, Transportation: 0, Food: 0, Energy: 0 },
    ];
    for (const rec of emissionRecords) {
      let idx = -1;
      if (rec.date >= addDaysISO(today, -6)) idx = 3;
      else if (rec.date >= addDaysISO(today, -13)) idx = 2;
      else if (rec.date >= addDaysISO(today, -20)) idx = 1;
      else if (rec.date >= addDaysISO(today, -27)) idx = 0;

      if (idx >= 0) {
        weeklyTrend[idx][rec.category] += rec.co2eKg;
        weeklyTrend[idx].total += rec.co2eKg;
      }
    }
    for (const w of weeklyTrend) {
      w.total = Number(w.total.toFixed(2));
      w.Transportation = Number(w.Transportation.toFixed(2));
      w.Food = Number(w.Food.toFixed(2));
      w.Energy = Number(w.Energy.toFixed(2));
    }

    const monthlyComparison = [
      {
        month: 'Target Baseline',
        emissions: Number((budget.monthlyBudgetKg * (1 + budget.reductionTargetPct / 100)).toFixed(1)),
        budget: budget.monthlyBudgetKg,
      },
      {
        month: 'Current 30-Day',
        emissions: Number(monthlyCo2Kg.toFixed(1)),
        budget: budget.monthlyBudgetKg,
      },
      {
        month: 'Projected Month',
        emissions: Number(((weeklyCo2Kg / 7) * 30).toFixed(1)),
        budget: budget.monthlyBudgetKg,
      },
    ];

    return {
      todayCo2Kg: Number(todayCo2Kg.toFixed(2)),
      weeklyCo2Kg: Number(weeklyCo2Kg.toFixed(2)),
      monthlyCo2Kg: Number(monthlyCo2Kg.toFixed(2)),
      reductionPct,
      impactScore: rawScore,
      breakdown: {
        Transportation: Number(breakdown.Transportation.toFixed(2)),
        Food: Number(breakdown.Food.toFixed(2)),
        Energy: Number(breakdown.Energy.toFixed(2)),
      },
      dailyTrend,
      weeklyTrend,
      monthlyComparison,
    };
  }, [budget, emissionRecords]);

  const generateAIRecommendations = useCallback(async () => {
    const recentHighlights = emissionRecords
      .slice(0, 10)
      .map((r) => `${r.date} | ${r.category}: ${r.title} (${r.co2eKg.toFixed(2)} kg CO2e)`);

    const resp = await fetch('/api/recommendations/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stats: {
          totalTodayKg: metrics.todayCo2Kg,
          totalWeeklyKg: metrics.weeklyCo2Kg,
          totalMonthlyKg: metrics.monthlyCo2Kg,
          dailyBudgetKg: budget.dailyBudgetKg,
          monthlyBudgetKg: budget.monthlyBudgetKg,
          region: profile.locationRegion,
          breakdown: metrics.breakdown,
          recentHighlights,
        },
      }),
    });

    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || 'Unable to generate AI sustainability recommendations.');
    }

    const aiData = data as AIRecommendationPayload;
    setAiInsightSummary({
      summary: aiData.summary,
      highEmissionSource: aiData.highEmissionSource,
      weeklyPlan: aiData.weeklyPlan ?? [],
    });

    const uid = user?.uid ?? 'demo_user';
    const created: Recommendation[] = (aiData.recommendations ?? []).slice(0, 5).map((r) => ({
      id: makeId('ai'),
      userId: uid,
      title: String(r.title).slice(0, 140),
      category: (['Transportation', 'Food', 'Energy', 'Lifestyle'].includes(r.category)
        ? r.category
        : 'Lifestyle') as Recommendation['category'],
      priority: (['High', 'Medium', 'Low'].includes(r.priority)
        ? r.priority
        : 'Medium') as Recommendation['priority'],
      estimatedSavingsKg: Math.max(0, Math.min(10000, Number(r.estimatedSavingsKg) || 0)),
      rationale: String(r.rationale).slice(0, 600),
      actionSteps: (Array.isArray(r.actionSteps) && r.actionSteps.length > 0
        ? r.actionSteps
        : ['Review activity log for reduction opportunity.']
      )
        .slice(0, 5)
        .map((s) => String(s).slice(0, 200)),
      saved: false,
    }));

    if (user && created.length > 0) {
      try {
        const batch = writeBatch(db);
        for (const rec of created) {
          const { id, ...payload } = rec;
          batch.set(doc(db, 'recommendations', id), {
            ...payload,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'recommendations');
      }
    }

    setRecommendations((prev) => [...created, ...prev]);
    showToast('success', `Generated ${created.length} personalized AI recommendations.`);
  }, [budget.dailyBudgetKg, budget.monthlyBudgetKg, emissionRecords, metrics, profile.locationRegion, showToast, user]);

  const toggleSaveRecommendation = useCallback(
    async (recId: string) => {
      const target = recommendations.find((r) => r.id === recId);
      if (!target) return;
      const nextSaved = !target.saved;

      if (user) {
        try {
          await setDoc(
            doc(db, 'recommendations', recId),
            { saved: nextSaved },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `recommendations/${recId}`);
        }
      }

      setRecommendations((prev) =>
        prev.map((r) => (r.id === recId ? { ...r, saved: nextSaved } : r))
      );
      showToast('success', nextSaved ? 'Recommendation saved to profile.' : 'Removed from saved list.');
    },
    [recommendations, showToast, user]
  );

  const deleteRecommendation = useCallback(
    async (recId: string) => {
      if (user) {
        try {
          await deleteDoc(doc(db, 'recommendations', recId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `recommendations/${recId}`);
        }
      }
      setRecommendations((prev) => prev.filter((r) => r.id !== recId));
    },
    [user]
  );

  const loadSampleCloudData = useCallback(async () => {
    if (!user) return;
    const uid = user.uid;
    try {
      const batch = writeBatch(db);
      const sampleTr = DEMO_TRANSPORT_LOGS.slice(0, 3);
      const sampleFd = DEMO_FOOD_LOGS.slice(0, 3);
      const sampleEn = DEMO_ENERGY_LOGS.slice(0, 2);

      const newTr: TransportationLog[] = [];
      const newFd: FoodLog[] = [];
      const newEn: EnergyLog[] = [];
      const newEr: EmissionRecord[] = [];

      for (const t of sampleTr) {
        const id = makeId('tr');
        const recId = makeId('rec');
        const item: TransportationLog = { ...t, id, userId: uid };
        const rec: EmissionRecord = {
          id: recId,
          userId: uid,
          category: 'Transportation',
          title: `${t.transportType} (${t.distanceKm} km)`,
          date: t.date,
          co2eKg: t.co2eKg,
          emissionFactor: t.emissionFactor,
          calculationSource: 'Sample Starter Data',
          sourceLogId: id,
        };
        const { id: _tid, ...tp } = item;
        const { id: _rid, ...rp } = rec;
        batch.set(doc(db, 'transportation', id), { ...tp, createdAt: serverTimestamp() });
        batch.set(doc(db, 'emission_records', recId), { ...rp, createdAt: serverTimestamp() });
        newTr.push(item);
        newEr.push(rec);
      }

      for (const f of sampleFd) {
        const id = makeId('fd');
        const recId = makeId('rec');
        const item: FoodLog = { ...f, id, userId: uid };
        const rec: EmissionRecord = {
          id: recId,
          userId: uid,
          category: 'Food',
          title: `${f.foodItem} (${f.category})`,
          date: f.date,
          co2eKg: f.co2eKg,
          emissionFactor: f.emissionFactor,
          calculationSource: 'Sample Starter Data',
          sourceLogId: id,
        };
        const { id: _fid, ...fp } = item;
        const { id: _rid, ...rp } = rec;
        batch.set(doc(db, 'food_logs', id), { ...fp, createdAt: serverTimestamp() });
        batch.set(doc(db, 'emission_records', recId), { ...rp, createdAt: serverTimestamp() });
        newFd.push(item);
        newEr.push(rec);
      }

      for (const e of sampleEn) {
        const id = makeId('en');
        const recId = makeId('rec');
        const item: EnergyLog = { ...e, id, userId: uid };
        const rec: EmissionRecord = {
          id: recId,
          userId: uid,
          category: 'Energy',
          title: `${e.energyType} (${e.quantity} ${e.unit})`,
          date: e.date,
          co2eKg: e.co2eKg,
          emissionFactor: e.emissionFactor,
          calculationSource: 'Sample Starter Data',
          sourceLogId: id,
        };
        const { id: _eid, ...ep } = item;
        const { id: _rid, ...rp } = rec;
        batch.set(doc(db, 'energy_logs', id), { ...ep, createdAt: serverTimestamp() });
        batch.set(doc(db, 'emission_records', recId), { ...rp, createdAt: serverTimestamp() });
        newEn.push(item);
        newEr.push(rec);
      }

      await batch.commit();
      const mergedTr = [...newTr, ...transportLogs].sort((a, b) => b.date.localeCompare(a.date));
      const mergedFd = [...newFd, ...foodLogs].sort((a, b) => b.date.localeCompare(a.date));
      const mergedEn = [...newEn, ...energyLogs].sort((a, b) => b.date.localeCompare(a.date));
      const mergedEr = [...newEr, ...emissionRecords].sort((a, b) => b.date.localeCompare(a.date));

      setTransportLogs(mergedTr);
      setFoodLogs(mergedFd);
      setEnergyLogs(mergedEn);
      setEmissionRecords(mergedEr);
      showToast('success', 'Loaded 8 starter sample logs into your Firestore ledger.');

      await evaluateAndUnlockAchievements(
        mergedTr,
        mergedFd,
        mergedEr,
        budget,
        achievements,
        uid
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'sample_seed');
    }
  }, [
    achievements,
    budget,
    emissionRecords,
    energyLogs,
    evaluateAndUnlockAchievements,
    foodLogs,
    showToast,
    transportLogs,
    user,
  ]);

  return (
    <EcoTrackContext.Provider
      value={{
        authReady,
        user,
        isDemoMode,
        loadingData,
        profile,
        budget,
        transportLogs,
        foodLogs,
        energyLogs,
        emissionRecords,
        recommendations,
        achievements,
        aiInsightSummary,
        metrics,
        toast,
        dismissToast,
        showToast,
        loginWithGoogle,
        logout,
        enterDemoMode,
        logTransportation,
        logFood,
        logEnergy,
        deleteActivityRecord,
        updateBudget,
        updateProfile,
        generateAIRecommendations,
        toggleSaveRecommendation,
        deleteRecommendation,
        loadSampleCloudData,
      }}
    >
      {children}
    </EcoTrackContext.Provider>
  );
}

export function useEcoTrack() {
  const ctx = useContext(EcoTrackContext);
  if (!ctx) throw new Error('useEcoTrack must be used inside EcoTrackProvider');
  return ctx;
}
