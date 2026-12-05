import React from 'react';
import {AbsoluteFill} from 'remotion';
import {castFile, Citizen, City, Fish, Jonah, King, Mood, Sailor, Ship, Soldier, Ticket} from './components/Characters';
import {sans} from './lib/fonts';

/** Contact sheet of every artwork slot: shows your PNG where present, otherwise the built-in SVG. */
const MOODS: Mood[] = ['neutral', 'happy', 'worried', 'sad', 'angry', 'shout'];

const Cell: React.FC<{label: string; png: string | null; children: React.ReactNode; w?: number; h?: number}> = ({label, png, children, w = 160, h = 175}) => (
	<div style={{width: w, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
		<div style={{height: h, display: 'flex', alignItems: 'flex-end'}}>{children}</div>
		<div style={{fontFamily: sans, fontWeight: 800, fontSize: 20, color: png ? '#5fe08a' : '#ffb35c', textAlign: 'center', lineHeight: 1.1}}>
			{label}
			<div style={{fontSize: 15, fontWeight: 600, color: '#c9d3dc'}}>{png ? png.replace('cast/', '') : 'built-in SVG'}</div>
		</div>
	</div>
);

const Row: React.FC<{title: string; children: React.ReactNode}> = ({title, children}) => (
	<div style={{marginBottom: 10}}>
		<div style={{fontFamily: sans, fontWeight: 900, fontSize: 30, color: 'white', marginBottom: 6}}>{title}</div>
		<div style={{display: 'flex', flexWrap: 'wrap', gap: 4, rowGap: 8}}>{children}</div>
	</div>
);

const pick = (keys: string[], mood: Mood) => castFile(...keys.map((k) => `${k}_${mood}`), ...keys);

export const CastSheet: React.FC = () => (
	<AbsoluteFill style={{background: '#16222e', padding: 36}}>
		<div style={{fontFamily: sans, fontWeight: 900, fontSize: 40, color: '#ffd35c', marginBottom: 14}}>
			Cast sheet · <span style={{color: '#5fe08a'}}>green = your PNG</span> · <span style={{color: '#ffb35c'}}>orange = built-in</span>
		</div>
		<Row title="Jonah">
			{MOODS.map((m) => (
				<Cell key={m} label={m} png={pick(['jonah'], m)}>
					<Jonah width={120} mood={m} />
				</Cell>
			))}
		</Row>
		<Row title="Sailors · Soldier · King">
			{(['neutral', 'worried', 'shout'] as Mood[]).map((m) => (
				<Cell key={m} label={`sailor ${m}`} png={pick(['sailor'], m)}>
					<Sailor width={110} mood={m} />
				</Cell>
			))}
			<Cell label="sailor2 worried" png={pick(['sailor2', 'sailor'], 'worried')}>
				<Sailor width={110} mood="worried" second color="#e0a43a" />
			</Cell>
			<Cell label="soldier" png={pick(['soldier'], 'angry')}>
				<Soldier width={110} />
			</Cell>
			{(['worried', 'sad', 'happy'] as Mood[]).map((m) => (
				<Cell key={m} label={`king ${m}`} png={pick(['king'], m)}>
					<King width={120} mood={m} />
				</Cell>
			))}
		</Row>
		<Row title="Townspeople (worried · sad · happy)">
			{[0, 1, 2, 3, 4, 5].map((i) => (
				<Cell key={i} label={`citizen${i + 1}`} png={pick([`citizen${i + 1}`, 'citizen'], 'worried')}>
					<div style={{display: 'flex', alignItems: 'flex-end'}}>
						{(['worried', 'sad', 'happy'] as Mood[]).map((m) => (
							<Citizen key={m} i={i} width={56} mood={m} />
						))}
					</div>
				</Cell>
			))}
		</Row>
		<Row title="Props">
			<Cell label="ship (+ crew)" png={castFile('ship_front', 'ship')} w={330} h={260}>
				<Ship width={320}>
					<Sailor width={64} />
					<Jonah width={64} mood="worried" />
					<Sailor width={64} second flip color="#e0a43a" />
				</Ship>
			</Cell>
			<Cell label="fish closed" png={castFile('fish_closed', 'fish')} w={330} h={260}>
				<Fish width={320} open={0} />
			</Cell>
			<Cell label="fish open" png={castFile('fish_open')} w={330} h={260}>
				<Fish width={320} open={1} />
			</Cell>
			<Cell label="city (Nineveh)" png={castFile('city')} w={330} h={230}>
				<City width={300} />
			</Cell>
			<Cell label="ticket" png={castFile('ticket')} w={560} h={230}>
				<div style={{scale: '0.85', transformOrigin: '50% 100%'}}>
					<Ticket dest="TARSHISH" stamp={1} />
				</div>
			</Cell>
		</Row>
	</AbsoluteFill>
);
