'use client';

import React, { useState, useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Points, PointMaterial } from '@react-three/drei';
import { WebGLContextManager } from '@/components/ui/webgl-context-manager';
import { WebGLFallback, useWebGLSupport } from '@/components/ui/webgl-fallback';
import { WebGLErrorBoundary } from '@/components/ui/webgl-error-boundary';
import { useToast } from '@/components/ui/use-toast';

const ThreeJSBackground: React.FC = () => {
  const ref = useRef<any>(null);
  const [contextLost, setContextLost] = useState(false);

  const [sphere] = useState<Float32Array>(() => {
    const positions = new Float32Array(1000 * 3);
    for (let i = 0; i < 1000; i++) {
      const r = 4.5 + Math.random() * 2;
      const t = Math.random() * Math.PI;
      const p = Math.random() * Math.PI * 2;
      positions[i * 3] = r * Math.sin(t) * Math.cos(p);
      positions[i * 3 + 1] = r * Math.sin(t) * Math.sin(p);
      positions[i * 3 + 2] = r * Math.cos(t);
    }
    return positions;
  });

  useFrame((_, delta) => {
    if (ref.current && !contextLost) {
      ref.current.rotation.x -= delta / 40;
      ref.current.rotation.y -= delta / 50;
    }
  });

  return (
    <>
      <WebGLContextManager
        id="question-bank-background"
        onContextLost={() => {
          setContextLost(true);
        }}
        onContextRestored={() => {
          setContextLost(false);
        }}
      />
      {!contextLost && (
        <Points
          ref={ref}
          positions={sphere}
          stride={3}
          frustumCulled={false}
        >
          <PointMaterial
            transparent
            color="#4A5568"
            size={0.015}
            sizeAttenuation={true}
            depthWrite={false}
            alphaTest={0.1}
          />
        </Points>
      )}
    </>
  );
};

export default function QuestionBankBackground() {
  const [webglContextLost, setWebglContextLost] = useState(false);
  const { toast } = useToast();
  const webglSupported = useWebGLSupport();

  return (
    <div className="absolute inset-0 z-0 pointer-events-none">
      <WebGLErrorBoundary>
        <WebGLFallback webglSupported={webglSupported}>
          <Suspense
            fallback={
              <div className="w-full h-full bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800" />
            }
          >
            <Canvas
              camera={{ position: [0, 0, 5] }}
              frameloop="demand"
              dpr={[1, 1.5]}
              gl={{
                powerPreference: 'high-performance',
                antialias: true,
                alpha: false,
                stencil: false,
                depth: true,
              }}
              onCreated={({ gl }) => {
                gl.setClearColor(0x000000, 0);
                const canvas = gl.domElement;
                canvas.addEventListener('webglcontextlost', (event: Event) => {
                  event.preventDefault();
                  setWebglContextLost(true);
                  toast({
                    title: 'Graphics Issue',
                    description: 'Enhanced graphics temporarily unavailable. The page will continue to work normally.',
                    variant: 'default',
                  });
                });

                canvas.addEventListener('webglcontextrestored', () => {
                  setWebglContextLost(false);
                  toast({
                    title: 'Graphics Restored',
                    description: 'Enhanced graphics are back online.',
                    variant: 'default',
                  });
                });
              }}
            >
              <ThreeJSBackground />
            </Canvas>
          </Suspense>
        </WebGLFallback>
      </WebGLErrorBoundary>
      {webglContextLost && (
        <div className="absolute top-4 right-4 z-20">
          <div className="bg-yellow-100 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700 rounded-lg px-3 py-2 text-sm text-yellow-800 dark:text-yellow-200">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
              <span>Graphics temporarily unavailable</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
