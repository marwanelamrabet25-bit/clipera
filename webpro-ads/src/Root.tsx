import React from 'react';
import { Composition } from 'remotion';
import './theme';
import { V1 } from './videos/V1';
import { V2 } from './videos/V2';
import { V3 } from './videos/V3';
import { V4 } from './videos/V4';
import { V5 } from './videos/V5';
import { W01 } from './videos/W01';
import { W02 } from './videos/W02';
import { W03 } from './videos/W03';
import { W04 } from './videos/W04';
import { W05 } from './videos/W05';
import t_v1 from '../data/timeline/v1.json';
import t_v2 from '../data/timeline/v2.json';
import t_v3 from '../data/timeline/v3.json';
import t_v4 from '../data/timeline/v4.json';
import t_v5 from '../data/timeline/v5.json';
import t_w01 from '../data/timeline/w01.json';
import t_w02 from '../data/timeline/w02.json';
import t_w03 from '../data/timeline/w03.json';
import t_w04 from '../data/timeline/w04.json';
import t_w05 from '../data/timeline/w05.json';

const P = { fps: 60, width: 1080, height: 1920, defaultProps: { safe: false } };
export const Root: React.FC = () => (
  <>
    <Composition id="v1" component={V1} durationInFrames={t_v1.durationInFrames} {...P} />
    <Composition id="v2" component={V2} durationInFrames={t_v2.durationInFrames} {...P} />
    <Composition id="v3" component={V3} durationInFrames={t_v3.durationInFrames} {...P} />
    <Composition id="v4" component={V4} durationInFrames={t_v4.durationInFrames} {...P} />
    <Composition id="v5" component={V5} durationInFrames={t_v5.durationInFrames} {...P} />
    <Composition id="w01" component={W01} durationInFrames={t_w01.durationInFrames} {...P} />
    <Composition id="w02" component={W02} durationInFrames={t_w02.durationInFrames} {...P} />
    <Composition id="w03" component={W03} durationInFrames={t_w03.durationInFrames} {...P} />
    <Composition id="w04" component={W04} durationInFrames={t_w04.durationInFrames} {...P} />
    <Composition id="w05" component={W05} durationInFrames={t_w05.durationInFrames} {...P} />
  </>
);
