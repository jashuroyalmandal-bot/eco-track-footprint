import React, { useMemo, useState } from 'react';
import { Car, Info, Plus, Trash2 } from 'lucide-react';
import { ReliableImage } from '../components/ReliableImage.tsx';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';
import type { FuelType, TransportType } from '../shared/carbonTypes.ts';
import { calculateTransportEmissionLocal, TRANSPORT_FACTORS } from '../shared/emissionFactors.ts';

const TRANSPORT_MODES: TransportType[] = [
  'Car',
  'Electric Vehicle',
  'Bus',
  'Train',
  'Bike',
  'Walking',
];

export function TransportationPage() {
  const { transportLogs, emissionRecords, logTransportation, deleteActivityRecord } = useEcoTrack();
  const [transportType, setTransportType] = useState<TransportType>('Car');
  const [fuelType, setFuelType] = useState<FuelType>('Petrol');
  const [distanceKm, setDistanceKm] = useState('18');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const allowedFuels = useMemo(
    () => Object.keys(TRANSPORT_FACTORS[transportType]) as FuelType[],
    [transportType]
  );

  const handleModeChange = (nextMode: TransportType) => {
    setTransportType(nextMode);
    const nextAllowed = Object.keys(TRANSPORT_FACTORS[nextMode]) as FuelType[];
    if (!nextAllowed.includes(fuelType)) {
      setFuelType(nextAllowed[0] ?? 'None');
    }
  };

  const preview = useMemo(() => {
    const dist = Number(distanceKm);
    if (!Number.isFinite(dist) || dist <= 0) return null;
    return calculateTransportEmissionLocal(transportType, fuelType, dist);
  }, [distanceKm, fuelType, transportType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const dist = Number(distanceKm);
    if (!Number.isFinite(dist) || dist <= 0 || dist > 50000) return;

    setSubmitting(true);
    try {
      await logTransportation({
        transportType,
        fuelType,
        distanceKm: dist,
        date,
        notes,
      });
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  const totalTransportKg = transportLogs.reduce((acc, t) => acc + t.co2eKg, 0);
  const totalDistanceKm = transportLogs.reduce((acc, t) => acc + t.distanceKm, 0);

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-8 p-6 flex flex-col justify-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Transportation Tracking
          </h1>
          <p className="text-sm text-slate-600">
            Record daily commutes and trips across cars, transit, EVs, cycling, and walking.
          </p>
          <p className="text-sm text-slate-600 font-mono-num pt-1">
            Logged Total: <strong className="text-slate-900">{totalTransportKg.toFixed(2)} kg CO₂e</strong> across{' '}
            <strong className="text-slate-900">{totalDistanceKm.toFixed(1)} km</strong>
          </p>
        </div>
        <div className="md:col-span-4 h-36 md:h-auto overflow-hidden bg-slate-100">
          <ReliableImage
            src="/src/assets/images/ecotrack_transport_card_1797579159457.jpg"
            alt="Electric commuter train and cyclists"
            className="w-full h-full object-cover"
            fallbackLabel="Transportation"
            FallbackIcon={Car}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Car className="w-5 h-5 text-emerald-800" />
            <h2 className="text-base font-semibold text-slate-900">Log Travel Activity</h2>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">Transportation Mode</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TRANSPORT_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleModeChange(mode)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    transportType === mode
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="tr-fuel" className="block text-xs font-medium text-slate-700">
                Fuel / Drivetrain Type
              </label>
              <select
                id="tr-fuel"
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value as FuelType)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {allowedFuels.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tr-dist" className="block text-xs font-medium text-slate-700">
                Distance (km)
              </label>
              <input
                id="tr-dist"
                type="number"
                step="0.1"
                min="0.1"
                max="50000"
                required
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="tr-date" className="block text-xs font-medium text-slate-700">
                Date of Travel
              </label>
              <input
                id="tr-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tr-notes" className="block text-xs font-medium text-slate-700">
                Trip Note (Optional)
              </label>
              <input
                id="tr-notes"
                type="text"
                maxLength={240}
                placeholder="e.g., Office commute"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          {preview && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-medium text-slate-800">
                  <Info className="w-3.5 h-3.5 text-emerald-700" />
                  Estimated Trip Emissions
                </span>
                <span className="font-mono-num font-semibold text-emerald-900">
                  {preview.co2eKg.toFixed(3)} kg CO₂e
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Factor: {preview.emissionFactor.toFixed(3)} {preview.unitLabel} · {preview.assumptions}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Calculating & Saving...' : 'Record Transportation Log'}</span>
          </button>
        </form>

        {/* Logs Table */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Transportation History</h2>
            <span className="text-xs text-slate-500 font-mono-num">{transportLogs.length} entries</span>
          </div>

          {transportLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No transportation trips recorded yet. Use the form to log your first trip.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-6 font-medium">Mode & Fuel</th>
                    <th className="py-3 px-4 font-medium">Date</th>
                    <th className="py-3 px-4 font-medium text-right">Distance</th>
                    <th className="py-3 px-4 font-medium text-right">CO₂e</th>
                    <th className="py-3 px-4 font-medium text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {transportLogs.map((log) => {
                    const linkedRecord = emissionRecords.find((r) => r.sourceLogId === log.id);
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6">
                          <p className="font-medium text-slate-900">{log.transportType}</p>
                          <p className="text-xs text-slate-500">
                            {log.fuelType}
                            {log.notes ? ` · ${log.notes}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono-num text-slate-600">{log.date}</td>
                        <td className="py-3 px-4 text-right font-mono-num text-slate-700">
                          {log.distanceKm.toFixed(1)} km
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
                          {log.co2eKg.toFixed(2)} kg
                        </td>
                        <td className="py-3 px-4 text-right">
                          {linkedRecord && (
                            <button
                              type="button"
                              onClick={() => deleteActivityRecord(linkedRecord)}
                              className="p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors"
                              aria-label={`Delete ${log.transportType} log`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
