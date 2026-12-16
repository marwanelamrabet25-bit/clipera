"""Régénère src/Root.tsx : série 1 (v1–v5) + toutes les scènes W01…W15 présentes."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ws = sorted(f[:-4] for f in os.listdir(f'{ROOT}/src/videos') if f.startswith('W') and f.endswith('.tsx'))
vs = [f'V{i}' for i in range(1, 6)]
lines = ["import React from 'react';", "import { Composition } from 'remotion';", "import './theme';"]
for c in vs + ws: lines.append(f"import {{ {c} }} from './videos/{c}';")
for c in vs + ws: lines.append(f"import t_{c.lower()} from '../data/timeline/{c.lower()}.json';")
lines += ["", "const P = { fps: 60, width: 1080, height: 1920, defaultProps: { safe: false } };", "export const Root: React.FC = () => (", "  <>"]
for c in vs + ws: lines.append(f'    <Composition id="{c.lower()}" component={{{c}}} durationInFrames={{t_{c.lower()}.durationInFrames}} {{...P}} />')
lines += ["  </>", ");", ""]
open(f'{ROOT}/src/Root.tsx', 'w').write('\n'.join(lines))
print('Root :', ', '.join(vs + ws))
