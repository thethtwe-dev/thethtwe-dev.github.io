import { useState } from 'react';

import { Tabs } from '@/components/ui/Tabs';

import { AreaPanel } from './components/AreaPanel';
import { GoldPanel } from './components/GoldPanel';
import { TemperaturePanel } from './components/TemperaturePanel';
import { UnitTable } from './components/UnitTable';
import { BINARY_DATA_UNITS, DECIMAL_DATA_UNITS } from './logic/units';

type Category = 'gold' | 'area' | 'length' | 'weight' | 'temperature' | 'data';

const DATA_GROUPS = [
  {
    title: 'Decimal (SI) — base 1000',
    description: '1 KB = 1,000 bytes. Used for drive sizes and network speeds.',
    units: DECIMAL_DATA_UNITS,
  },
  {
    title: 'Binary (IEC) — base 1024',
    description: '1 KiB = 1,024 bytes. Often what operating systems and RAM report.',
    units: BINARY_DATA_UNITS,
  },
];

/**
 * Unit, Gold & Area Converter. All arithmetic is exact (BigInt rationals in logic/), so results
 * never show floating-point artifacts.
 */
export default function UnitConverter() {
  const [tab, setTab] = useState<Category>('gold');
  return (
    <Tabs
      label="Category"
      value={tab}
      onValueChange={setTab}
      items={[
        { value: 'gold', label: 'Gold ရွှေ', content: <GoldPanel /> },
        { value: 'area', label: 'Area ဧရိယာ', content: <AreaPanel /> },
        {
          value: 'length',
          label: 'Length',
          content: <UnitTable category="length" defaultUnit="ft" defaultValue="10" />,
        },
        {
          value: 'weight',
          label: 'Weight',
          content: <UnitTable category="weight" defaultUnit="viss" defaultValue="1" />,
        },
        { value: 'temperature', label: 'Temperature', content: <TemperaturePanel /> },
        {
          value: 'data',
          label: 'Data',
          content: (
            <UnitTable category="data" defaultUnit="GB" defaultValue="1" groups={DATA_GROUPS} />
          ),
        },
      ]}
    />
  );
}
