import type { Quality } from './types';

/** What the browser tells us about the device, gathered without creating any extra WebGL context. */
export interface DeviceSignals {
  touch: boolean;
  cores?: number;
  /** navigator.deviceMemory in GB (Chrome/Android only; rounded down, capped at 8) */
  memory?: number;
  /** unmasked GPU renderer string, read from the real renderer once it exists */
  gpu?: string;
  /** a phone or tablet that has shown on earlier visits that light graphics are easy for it (src/app/handheld.ts) */
  proven?: boolean;
}

export type QualityReason = 'software' | 'touch' | 'modest' | 'capable';

/** GPU strings that mean "no graphics chip": the CPU draws every pixel. */
const SOFTWARE_GPU = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i;

/**
 * Pick graphics quality for a first-time visitor. 'high' is never chosen automatically: it doubles
 * shadow-map memory and pixel count, which only owners of strong machines should opt into.
 */
export function pickQuality(s: DeviceSignals): { quality: Quality; reason: QualityReason } {
  if (s.gpu && SOFTWARE_GPU.test(s.gpu)) return { quality: 'low', reason: 'software' };
  if (s.touch && s.proven) return { quality: 'medium', reason: 'capable' };
  if (s.touch) return { quality: 'low', reason: 'touch' };
  if ((s.cores !== undefined && s.cores <= 4) || (s.memory !== undefined && s.memory <= 4)) return { quality: 'low', reason: 'modest' };
  return { quality: 'medium', reason: 'capable' };
}

/** The unmasked GPU name, when the browser shares it (many privacy-focused browsers don't). */
export function gpuName(gl: WebGLRenderingContext | WebGL2RenderingContext): string | undefined {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) as string || undefined;
  } catch { return undefined; }
}
