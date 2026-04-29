interface ComparisonInput {
  pipeDiameterDn: number;
  systemLengthM: number;
  flowScfm: number;
  pressurePsi: number;
  systemType: 'closed_loop' | 'linear';
  annualElectricityCost?: number;
}

interface MaterialComparison {
  material: string;
  roughness: number;
  frictionFactor: number;
  pressureDrop: number;
  pressureDropPsi: number;
  percentageVsAluminum: number;
  energyIncrease: number;
  annualExtraCost: number;
}

interface ComparisonResult {
  success: boolean;
  systemSpecs: {
    diameter: string;
    length: number;
    effectiveLength: number;
    flow: number;
    pressure: number;
    velocity: number;
    reynoldsNumber: number;
  };
  comparisons: MaterialComparison[];
  savings: {
    vsNewSteel: {
      annual: number;
      tenYear: number;
      twentyYear: number;
    };
    vsOldSteel: {
      annual: number;
      tenYear: number;
      twentyYear: number;
    };
  };
  keyPoints: string[];
}

const INTERNAL_DIAMETERS: Record<number, number> = {
  20: 17.5, 25: 22.5, 40: 36.5, 50: 45.7,
  63: 63.0, 80: 80.0, 100: 96.8, 150: 147.5, 200: 197.8
};

const ROUGHNESS = {
  aluminum: 0.001,
  steelNew: 0.045,
  steel5Years: 0.3,
  steel10Years: 1.0,
  steel15Years: 2.0
};

const KINEMATIC_VISCOSITY = 15.7e-6;
const AIR_DENSITY_7BAR = 8.4;

function calculateFrictionFactor(roughness: number, diameter: number, reynolds: number): number {
  const relativeRoughness = roughness / diameter;
  const term1 = Math.pow(relativeRoughness / 3.7, 1.11);
  const term2 = 6.9 / reynolds;
  const invSqrtF = -1.8 * Math.log10(term1 + term2);
  return 1 / (invSqrtF * invSqrtF);
}

function calculatePressureDrop(
  frictionFactor: number,
  length: number,
  diameter: number,
  velocity: number,
  density: number
): number {
  return frictionFactor * (length / diameter) * (density * velocity * velocity / 2);
}

export function compareWithSteel(input: ComparisonInput): ComparisonResult {
  const {
    pipeDiameterDn,
    systemLengthM,
    flowScfm,
    pressurePsi,
    systemType,
    annualElectricityCost = 10000
  } = input;

  const diameterMm = INTERNAL_DIAMETERS[pipeDiameterDn];
  if (!diameterMm) {
    return {
      success: false,
      systemSpecs: { diameter: '', length: 0, effectiveLength: 0, flow: 0, pressure: 0, velocity: 0, reynoldsNumber: 0 },
      comparisons: [],
      savings: { vsNewSteel: { annual: 0, tenYear: 0, twentyYear: 0 }, vsOldSteel: { annual: 0, tenYear: 0, twentyYear: 0 } },
      keyPoints: ['Diámetro no válido']
    };
  }

  const diameterM = diameterMm / 1000;
  const effectiveLength = systemType === 'closed_loop' ? systemLengthM / 2 : systemLengthM;
  const adjustedLength = effectiveLength * 1.15;
  const flowM3s = flowScfm * 0.000472;
  const area = Math.PI * diameterM * diameterM / 4;
  const velocity = flowM3s / area;
  const reynolds = (velocity * diameterM) / KINEMATIC_VISCOSITY;

  const materials = [
    { name: 'AIRpipe (Aluminio)', roughness: ROUGHNESS.aluminum },
    { name: 'Acero nuevo', roughness: ROUGHNESS.steelNew },
    { name: 'Acero 5 años', roughness: ROUGHNESS.steel5Years },
    { name: 'Acero 10 años', roughness: ROUGHNESS.steel10Years },
    { name: 'Acero 15 años', roughness: ROUGHNESS.steel15Years }
  ];

  const comparisons: MaterialComparison[] = [];
  let aluminumPressureDrop = 0;

  for (const mat of materials) {
    const frictionFactor = calculateFrictionFactor(mat.roughness, diameterMm, reynolds);
    const pressureDropPa = calculatePressureDrop(
      frictionFactor,
      adjustedLength,
      diameterM,
      velocity,
      AIR_DENSITY_7BAR
    );
    const pressureDropBar = pressureDropPa / 100000;
    const pressureDropPsiVal = pressureDropBar * 14.504;

    if (mat.name.includes('Aluminio')) {
      aluminumPressureDrop = pressureDropBar;
    }

    const percentageVsAluminum = aluminumPressureDrop > 0
      ? ((pressureDropBar - aluminumPressureDrop) / aluminumPressureDrop) * 100
      : 0;

    const extraPressureDrop = pressureDropBar - aluminumPressureDrop;
    const energyIncrease = extraPressureDrop * 7;
    const annualExtraCost = (energyIncrease / 100) * annualElectricityCost;

    comparisons.push({
      material: mat.name,
      roughness: mat.roughness,
      frictionFactor: Math.round(frictionFactor * 10000) / 10000,
      pressureDrop: Math.round(pressureDropBar * 1000) / 1000,
      pressureDropPsi: Math.round(pressureDropPsiVal * 100) / 100,
      percentageVsAluminum: Math.round(percentageVsAluminum),
      energyIncrease: Math.round(energyIncrease * 10) / 10,
      annualExtraCost: Math.round(annualExtraCost)
    });
  }

  const vsNewSteel = comparisons.find(c => c.material === 'Acero nuevo');
  const vsOldSteel = comparisons.find(c => c.material === 'Acero 10 años');

  const savings = {
    vsNewSteel: {
      annual: vsNewSteel?.annualExtraCost || 0,
      tenYear: (vsNewSteel?.annualExtraCost || 0) * 10,
      twentyYear: (vsNewSteel?.annualExtraCost || 0) * 20
    },
    vsOldSteel: {
      annual: vsOldSteel?.annualExtraCost || 0,
      tenYear: (vsOldSteel?.annualExtraCost || 0) * 10,
      twentyYear: (vsOldSteel?.annualExtraCost || 0) * 20
    }
  };

  const keyPoints = [
    `La rugosidad del aluminio (${ROUGHNESS.aluminum} mm) es ${Math.round(ROUGHNESS.steelNew / ROUGHNESS.aluminum)}x menor que el acero nuevo`,
    `El acero después de 10 años tiene rugosidad ${Math.round(ROUGHNESS.steel10Years / ROUGHNESS.aluminum)}x mayor que el aluminio`,
    `El aluminio NO se corroe y mantiene su eficiencia durante toda su vida útil`,
    `Ahorro estimado vs acero usado: $${savings.vsOldSteel.annual.toLocaleString()}/año`,
    `Garantía AIRpipe: 10 años - respaldamos la durabilidad`
  ];

  return {
    success: true,
    systemSpecs: {
      diameter: `DN${pipeDiameterDn} (${diameterMm}mm ID)`,
      length: systemLengthM,
      effectiveLength: Math.round(adjustedLength * 10) / 10,
      flow: flowScfm,
      pressure: pressurePsi,
      velocity: Math.round(velocity * 10) / 10,
      reynoldsNumber: Math.round(reynolds)
    },
    comparisons,
    savings,
    keyPoints
  };
}

export const comparisonService = { compareWithSteel };
