import React from 'react';
import { Composition } from 'remotion';
import './theme';
import { V1 } from './videos/V1';
import { V2 } from './videos/V2';
import { V3 } from './videos/V3';
import { V4 } from './videos/V4';
import { V5 } from './videos/V5';
import t1 from '../data/timeline/v1.json';
import t2 from '../data/timeline/v2.json';
import t3 from '../data/timeline/v3.json';
import t4 from '../data/timeline/v4.json';
import t5 from '../data/timeline/v5.json';

const P = { fps: 60, width: 1080, height: 1920, defaultProps: { safe: false } };
export const Root: React.FC = () => (
  <>
    <Composition id="v1" component={V1} durationInFrames={t1.durationInFrames} {...P} />
    <Composition id="v2" component={V2} durationInFrames={t2.durationInFrames} {...P} />
    <Composition id="v3" component={V3} durationInFrames={t3.durationInFrames} {...P} />
    <Composition id="v4" component={V4} durationInFrames={t4.durationInFrames} {...P} />
    <Composition id="v5" component={V5} durationInFrames={t5.durationInFrames} {...P} />
  </>
);
