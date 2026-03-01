/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RocketParams {
  bodyLength: number; // 10-50
  noseLength: number; // 5-20
  wingSize: number; // 5-15
  wingPosition: number; // 0-1 (from bottom)
}

export interface FlightData {
  id: string;
  timestamp: number;
  params: RocketParams;
  distance: number;
  maxAltitude: number;
  trajectory: { x: number; y: number }[];
  notes: string;
  appliedFactors?: string[];
  researchQuestion?: string;
  studentAnswer?: string;
}

export const INITIAL_PARAMS: RocketParams = {
  bodyLength: 30,
  noseLength: 10,
  wingSize: 10,
  wingPosition: 0.2,
};
