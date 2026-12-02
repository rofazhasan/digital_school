'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

const MathJaxContext = dynamic(
  () => import('better-react-mathjax').then((mod) => mod.MathJaxContext),
  { ssr: false }
);

const MATHJAX_CONFIG = {
  loader: {
    load: ['input/tex', 'output/chtml', 'output/svg', '[tex]/mhchem'],
  },
  tex: {
    inlineMath: [['$', '$'], ['\\(', '\\)']],
    displayMath: [['$$', '$$'], ['\\[', '\\]']],
    packages: { '[+]': ['mhchem', 'ams', 'base', 'extpfeil'] },
  },
  options: {
    enableEnrichment: false,
  },
};

const MATH_ROUTE_PREFIXES = [
  '/exams',
  '/question-bank',
  '/problem-solving',
  '/student/prac-perfect',
  '/create-question',
  '/ai-question-generator',
  '/test-diagrams',
  '/internal',
  '/demo',
  '/diagrams',
];

export function LazyMathJaxProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const needsMathJax = MATH_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (!needsMathJax) {
    return <>{children}</>;
  }

  return (
    <MathJaxContext version={3} config={MATHJAX_CONFIG}>
      {children}
    </MathJaxContext>
  );
}
