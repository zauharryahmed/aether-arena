import React from 'react';

export interface WebGLSupportInfo {
  supported: boolean;
  isSoftwareGl: boolean;
  reason?: string;
}

/**
 * Detects WebGL capability and software renderers (SwiftShader/llvmpipe/WARP)
 * from the GPU renderer string (never user agent), then releases the probe context.
 */
export function detectWebGLSupport(): WebGLSupportInfo {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: true, reason: 'no_dom' };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
      (canvas.getContext('webgl') as WebGLRenderingContext | null);

    if (!gl) {
      return { supported: false, isSoftwareGl: true, reason: 'webgl_unavailable' };
    }

    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const param = debugExt ? debugExt.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) ?? '');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererStr
    );

    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true, reason: 'probe_error' };
  }
}

interface Arena3DErrorBoundaryProps {
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

interface Arena3DErrorBoundaryState {
  hasError: boolean;
}

/**
 * ErrorBoundary wrapping the 3D arena canvas so any WebGL or Three.js runtime
 * issue cleanly falls back to the 2.5D/SVG board without crashing the match.
 */
export class Arena3DErrorBoundary extends React.Component<
  Arena3DErrorBoundaryProps,
  Arena3DErrorBoundaryState
> {
  constructor(props: Arena3DErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): Arena3DErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Fallback renders silently to avoid noisy UI errors during gameplay
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}
