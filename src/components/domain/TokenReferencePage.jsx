import React, { useState } from 'react';
import {
  Button,
  Field,
  Input,
  CurrencyInput,
  Select,
  SegmentedControl,
  Badge,
  Card,
  Switch,
} from '../ui';

/**
 * TokenReferencePage — internal design token & primitive verification sheet (#tokens).
 */
export function TokenReferencePage() {
  const [seg, setSeg] = useState('calendar');
  const [sw, setSw] = useState(true);
  const [amt, setAmt] = useState('1500');

  return (
    <div className="min-h-screen bg-page text-ink-primary p-8 max-w-[960px] mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-hero">Drachma Design Tokens</h1>
          <p className="text-sub text-ink-secondary">
            Foundations and primitives reference
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            document.documentElement.classList.toggle('dark');
          }}
        >
          Toggle dark
        </Button>
      </div>

      <Card className="space-y-4">
        <h2 className="text-title">Typography</h2>
        <p className="text-hero tabular-nums">₹80,650 (30/36 Hero)</p>
        <p className="text-title">Monthly summary (20/28 Title)</p>
        <p className="text-body">Specialty Coffee &amp; Croissant (14/20 Body)</p>
        <p className="text-sub text-ink-secondary">Secondary helper copy (13/18 Sub)</p>
        <p className="text-label text-ink-secondary">KPI label (12/16 Label)</p>
        <p className="text-micro uppercase text-ink-tertiary">COLUMN HEADER (11/16 Micro)</p>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-title">Primitives</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">Neutral</Badge>
          <Badge variant="brand" dot>
            Brand
          </Badge>
          <Badge variant="success" dot>
            Paid
          </Badge>
          <Badge variant="warning" dot>
            Unpaid
          </Badge>
          <Badge variant="danger" dot>
            Exceeded
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <SegmentedControl
            value={seg}
            onChange={setSeg}
            options={[
              { value: 'calendar', label: 'Calendar' },
              { value: 'expenses', label: 'Expenses' },
              { value: 'analytics', label: 'Analytics' },
            ]}
          />
          <Switch id="ref-sw" checked={sw} onChange={setSw} label="Active" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Description" htmlFor="ref-in">
            <Input id="ref-in" placeholder="Coffee" />
          </Field>
          <Field label="Amount" htmlFor="ref-cur">
            <CurrencyInput id="ref-cur" value={amt} onChange={(e) => setAmt(e.target.value)} />
          </Field>
          <Field label="Category" htmlFor="ref-sel">
            <Select id="ref-sel" defaultValue="food">
              <option value="food">Food &amp; Dining</option>
              <option value="bills">Bills &amp; Utilities</option>
            </Select>
          </Field>
        </div>
      </Card>
    </div>
  );
}
