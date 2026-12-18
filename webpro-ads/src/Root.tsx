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
import { W06 } from './videos/W06';
import { W07 } from './videos/W07';
import { W08 } from './videos/W08';
import { W09 } from './videos/W09';
import { W10 } from './videos/W10';
import { W11 } from './videos/W11';
import { W12 } from './videos/W12';
import { W13 } from './videos/W13';
import { W14 } from './videos/W14';
import { W15 } from './videos/W15';
import { X1 } from './videos/X1';
import { X2 } from './videos/X2';
import { X3 } from './videos/X3';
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
import t_w06 from '../data/timeline/w06.json';
import t_w07 from '../data/timeline/w07.json';
import t_w08 from '../data/timeline/w08.json';
import t_w09 from '../data/timeline/w09.json';
import t_w10 from '../data/timeline/w10.json';
import t_w11 from '../data/timeline/w11.json';
import t_w12 from '../data/timeline/w12.json';
import t_w13 from '../data/timeline/w13.json';
import t_w14 from '../data/timeline/w14.json';
import t_w15 from '../data/timeline/w15.json';
import t_x1 from '../data/timeline/x1.json';
import t_x2 from '../data/timeline/x2.json';
import t_x3 from '../data/timeline/x3.json';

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
    <Composition id="w06" component={W06} durationInFrames={t_w06.durationInFrames} {...P} />
    <Composition id="w07" component={W07} durationInFrames={t_w07.durationInFrames} {...P} />
    <Composition id="w08" component={W08} durationInFrames={t_w08.durationInFrames} {...P} />
    <Composition id="w09" component={W09} durationInFrames={t_w09.durationInFrames} {...P} />
    <Composition id="w10" component={W10} durationInFrames={t_w10.durationInFrames} {...P} />
    <Composition id="w11" component={W11} durationInFrames={t_w11.durationInFrames} {...P} />
    <Composition id="w12" component={W12} durationInFrames={t_w12.durationInFrames} {...P} />
    <Composition id="w13" component={W13} durationInFrames={t_w13.durationInFrames} {...P} />
    <Composition id="w14" component={W14} durationInFrames={t_w14.durationInFrames} {...P} />
    <Composition id="w15" component={W15} durationInFrames={t_w15.durationInFrames} {...P} />
    <Composition id="x1" component={X1} durationInFrames={t_x1.durationInFrames} {...P} />
    <Composition id="x2" component={X2} durationInFrames={t_x2.durationInFrames} {...P} />
    <Composition id="x3" component={X3} durationInFrames={t_x3.durationInFrames} {...P} />
  </>
);
