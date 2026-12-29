export interface SpinSetting {
  angle: number;
  swing: number;
}

export interface SpinHelper {
  spins: { id: string; name: string }[];
  strokes: { id: string; name: string; moveId: string }[];
  cells: { stroke: string; spin: string; light: SpinSetting; heavy: SpinSetting; note: string; better?: string; moveId?: string }[];
}
