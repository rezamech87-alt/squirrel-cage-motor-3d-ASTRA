export const FAULTS = ["overload", "locked", "phaseLoss", "imbalance", "undervoltage", "overcurrent", "bearing", "unbalance", "misalign", "brokenBar", "turnFault", "insulation", "blockedFan", "fanLoss", "water", "hot", "lube", "bearingCurrent", "driveLimit", "encoder", "jam", "restarts"] as const;
export type FaultId = (typeof FAULTS)[number];
