interface PipeSpec {
  dn: number;
  od: number;
  id: number;
  maxPressure: number;
  flowCapacity: Record<number, number>;
}

const PIPE_SPECS: Record<number, PipeSpec> = {
  20: { dn: 20, od: 20.1, id: 17.5, maxPressure: 300, flowCapacity: { 50: 45, 100: 35, 200: 25, 300: 20, 500: 15 } },
  25: { dn: 25, od: 25.1, id: 22.5, maxPressure: 300, flowCapacity: { 50: 75, 100: 60, 200: 45, 300: 35, 500: 28 } },
  40: { dn: 40, od: 40.1, id: 36.5, maxPressure: 300, flowCapacity: { 50: 190, 100: 150, 200: 110, 300: 90, 500: 70 } },
  50: { dn: 50, od: 50.1, id: 45.7, maxPressure: 232, flowCapacity: { 50: 320, 100: 250, 200: 180, 300: 150, 500: 120 } },
  63: { dn: 63, od: 67.6, id: 63.0, maxPressure: 232, flowCapacity: { 50: 500, 100: 400, 200: 300, 300: 250, 500: 200 } },
  80: { dn: 80, od: 84.8, id: 80.0, maxPressure: 232, flowCapacity: { 50: 800, 100: 650, 200: 500, 300: 420, 500: 340 } },
  100: { dn: 100, od: 101.8, id: 96.8, maxPressure: 232, flowCapacity: { 50: 1250, 100: 1000, 200: 780, 300: 650, 500: 520 } },
  150: { dn: 150, od: 153.0, id: 147.5, maxPressure: 232, flowCapacity: { 50: 2800, 100: 2200, 200: 1700, 300: 1400, 500: 1100 } },
  200: { dn: 200, od: 205.0, id: 197.8, maxPressure: 188, flowCapacity: { 50: 4800, 100: 3800, 200: 3000, 300: 2500, 500: 2000 } },
};

export interface SizingInput {
  systemLengthM: number;
  flowScfm: number;
  pressurePsi: number;
  systemType: 'closed_loop' | 'linear';
  pressureDropPercent?: number;
}

export interface SizingResult {
  success: boolean;
  recommended: {
    dn: number;
    inches: string;
    outerDiameterMm: number;
    innerDiameterMm: number;
    maxFlowScfm: number;
    capacityMarginPercent: number;
    maxPressurePsi: number;
  } | null;
  alternatives: Array<{
    dn: number;
    inches: string;
    maxFlowScfm: number;
    capacityMarginPercent: number;
  }>;
  inputSummary: {
    systemLengthM: number;
    effectiveLengthM: number;
    flowScfm: number;
    pressurePsi: number;
    systemType: string;
  };
  notes: string[];
  error?: string;
}

const DN_TO_INCHES: Record<number, string> = {
  20: '3/4"', 25: '1"', 40: '1-1/2"', 50: '2"',
  63: '2-1/2"', 80: '3"', 100: '4"', 150: '6"', 200: '8"'
};

function interpolateFlow(length: number, flowTable: Record<number, number>): number {
  const lengths = Object.keys(flowTable).map(Number).sort((a, b) => a - b);

  if (length <= lengths[0]) return flowTable[lengths[0]];
  if (length >= lengths[lengths.length - 1]) {
    return flowTable[lengths[lengths.length - 1]] * Math.sqrt(lengths[lengths.length - 1] / length);
  }

  for (let i = 0; i < lengths.length - 1; i++) {
    if (length >= lengths[i] && length <= lengths[i + 1]) {
      const l1 = lengths[i], l2 = lengths[i + 1];
      const f1 = flowTable[l1], f2 = flowTable[l2];
      return f1 + (f2 - f1) * (length - l1) / (l2 - l1);
    }
  }

  return flowTable[lengths[lengths.length - 1]];
}

export function calculateSizing(input: SizingInput): SizingResult {
  const { systemLengthM, flowScfm, pressurePsi, systemType } = input;

  if (systemLengthM <= 0 || flowScfm <= 0 || pressurePsi <= 0) {
    return {
      success: false,
      recommended: null,
      alternatives: [],
      inputSummary: { systemLengthM, effectiveLengthM: 0, flowScfm, pressurePsi, systemType },
      notes: [],
      error: 'Los valores deben ser mayores a cero'
    };
  }

  const effectiveLength = systemType === 'closed_loop' ? systemLengthM / 2 : systemLengthM;
  const fittingFactor = 1.15;
  const adjustedLength = effectiveLength * fittingFactor;

  const suitableDiameters: Array<{
    dn: number;
    inches: string;
    maxFlowScfm: number;
    capacityMarginPercent: number;
    maxPressurePsi: number;
    od: number;
    id: number;
  }> = [];

  for (const [dnStr, spec] of Object.entries(PIPE_SPECS)) {
    const dn = parseInt(dnStr);
    if (pressurePsi > spec.maxPressure) continue;

    const maxFlow = interpolateFlow(adjustedLength, spec.flowCapacity);

    if (maxFlow >= flowScfm) {
      const margin = ((maxFlow - flowScfm) / flowScfm) * 100;
      suitableDiameters.push({
        dn,
        inches: DN_TO_INCHES[dn],
        maxFlowScfm: Math.round(maxFlow),
        capacityMarginPercent: Math.round(margin),
        maxPressurePsi: spec.maxPressure,
        od: spec.od,
        id: spec.id
      });
    }
  }

  if (suitableDiameters.length === 0) {
    return {
      success: false,
      recommended: null,
      alternatives: [],
      inputSummary: {
        systemLengthM,
        effectiveLengthM: Math.round(adjustedLength * 10) / 10,
        flowScfm,
        pressurePsi,
        systemType
      },
      notes: [
        'No se encontró un diámetro que cumpla los requisitos',
        'Considere dividir el sistema en secciones',
        'O usar múltiples líneas paralelas'
      ],
      error: 'Flujo o longitud excede capacidades disponibles'
    };
  }

  const recommended = suitableDiameters[0];

  return {
    success: true,
    recommended: {
      dn: recommended.dn,
      inches: recommended.inches,
      outerDiameterMm: recommended.od,
      innerDiameterMm: recommended.id,
      maxFlowScfm: recommended.maxFlowScfm,
      capacityMarginPercent: recommended.capacityMarginPercent,
      maxPressurePsi: recommended.maxPressurePsi
    },
    alternatives: suitableDiameters.slice(1, 3).map(d => ({
      dn: d.dn,
      inches: d.inches,
      maxFlowScfm: d.maxFlowScfm,
      capacityMarginPercent: d.capacityMarginPercent
    })),
    inputSummary: {
      systemLengthM,
      effectiveLengthM: Math.round(adjustedLength * 10) / 10,
      flowScfm,
      pressurePsi,
      systemType: systemType === 'closed_loop' ? 'Loop cerrado' : 'Lineal'
    },
    notes: [
      `Sistema ${systemType === 'closed_loop' ? 'cerrado (loop)' : 'lineal'}`,
      `Longitud efectiva: ${Math.round(adjustedLength)}m (incluye factor de fittings)`,
      `Margen de capacidad: ${recommended.capacityMarginPercent}% sobre el flujo requerido`,
      recommended.capacityMarginPercent > 50
        ? '⚠️ Considere un diámetro menor para optimizar costos'
        : '✅ Dimensionamiento óptimo'
    ]
  };
}

export const sizingService = { calculate: calculateSizing };
