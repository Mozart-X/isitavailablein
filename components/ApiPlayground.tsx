'use client';

// Live, interactive API playground for the /api-docs page. Hits the real
// /api/v1/availability endpoint client-side (CORS is open) so a visitor can
// see a real JSON response in one click. This is the difference between a
// wall of docs and a "whoa, try it" demo that gets upvotes on HN/PH.

import { useState } from 'react';

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

type Row = {
  service_slug: string;
  service_name: string;
  country_iso2: string;
  country_name: string;
  status: string;
  source: string | null;
  source_type?: string;
  last_verified: string | null;
};

const EXAMPLES: Array<[string, string]> = [
  ['chatgpt', 'CN'],
  ['tiktok', 'US'],
  ['whatsapp', 'AE'],
  ['telegram', 'IR'],
  ['netflix', 'TR'],
];

const STATUS_WORD: Record<string, string> = {
  yes: 'Available',
  no: 'Blocked',
  partial: 'Partially available',
  vpn_only: 'VPN required',
  unknown: 'Unknown',
};

export default function ApiPlayground() {
  const [service, setService] = useState('chatgpt');
  const [country, setCountry] = useState('CN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [json, setJson] = useState<string | null>(null);
  const [row, setRow] = useState<Row | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  async function run(s = service, c = country) {
    const svc = s.trim().toLowerCase();
    const iso = c.trim().toUpperCase();
    if (!svc || !iso) return;
    const reqUrl = `/api/v1/availability?service=${encodeURIComponent(svc)}&country=${encodeURIComponent(iso)}`;
    setLoading(true);
    setError(null);
    setJson(null);
    setRow(null);
    setUrl(`https://isitavailablein.com${reqUrl}`);
    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'api_playground_run', pg_service: svc, pg_country: iso });
      if (typeof window.gtag === 'function') window.gtag('event', 'api_playground_run', { service: svc, country: iso });
    } catch {}
    try {
      const res = await fetch(reqUrl, { headers: { accept: 'application/json' } });
      const data = await res.json();
      setJson(JSON.stringify(data, null, 2));
      const first = Array.isArray(data?.data) && data.data.length ? (data.data[0] as Row) : null;
      setRow(first);
      if (!res.ok) setError(`HTTP ${res.status}`);
    } catch (e: any) {
      setError(e?.message || 'request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-lg)', padding: '1.25rem', margin: '1.25rem 0' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
        <code style={{ color: 'var(--ink-2)', fontSize: '0.85rem' }}>GET /api/v1/availability?service=</code>
        <input
          value={service}
          onChange={(e) => setService(e.target.value)}
          aria-label="service slug"
          placeholder="chatgpt"
          style={{ width: 130, padding: '0.4rem 0.55rem', border: '1px solid var(--line)', borderRadius: 8, fontFamily: 'ui-monospace, monospace', fontSize: '0.9rem' }}
        />
        <code style={{ color: 'var(--ink-2)', fontSize: '0.85rem' }}>&amp;country=</code>
        <input
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          aria-label="country ISO2"
          placeholder="CN"
          maxLength={2}
          style={{ width: 60, padding: '0.4rem 0.55rem', border: '1px solid var(--line)', borderRadius: 8, fontFamily: 'ui-monospace, monospace', fontSize: '0.9rem', textTransform: 'uppercase' }}
        />
        <button
          onClick={() => run()}
          disabled={loading}
          style={{ padding: '0.45rem 1.1rem', background: 'var(--ink)', color: '#fff', border: 0, borderRadius: 8, fontWeight: 600, cursor: loading ? 'wait' : 'pointer', fontSize: '0.9rem' }}
        >
          {loading ? 'Running…' : 'Run ▸'}
        </button>
      </div>

      <div style={{ marginTop: '0.6rem', fontSize: '0.8rem', color: 'var(--ink-3)' }}>
        Try:{' '}
        {EXAMPLES.map(([s, c], i) => (
          <span key={`${s}-${c}`}>
            {i > 0 && ' · '}
            <a
              href="#"
              onClick={(e) => { e.preventDefault(); setService(s); setCountry(c); run(s, c); }}
              style={{ fontWeight: 600 }}
            >{s} in {c}</a>
          </span>
        ))}
      </div>

      {row && !error && (
        <div style={{ marginTop: '0.9rem', padding: '0.7rem 0.9rem', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r)' }}>
          <strong>{row.service_name}</strong> in <strong>{row.country_name}</strong>:{' '}
          <span className={`status-badge status-${row.status}`}>{STATUS_WORD[row.status] || row.status}</span>
          {row.source_type && <span style={{ marginLeft: 8, fontSize: '0.78rem', color: 'var(--ink-3)' }}>source_type: {row.source_type}</span>}
        </div>
      )}

      {url && (
        <div style={{ marginTop: '0.7rem' }}>
          <a href={url} target="_blank" rel="noopener" style={{ fontSize: '0.82rem' }}>Open this request in a new tab ↗</a>
        </div>
      )}

      {error && (
        <p style={{ marginTop: '0.7rem', color: 'var(--no-fg)', fontSize: '0.9rem' }}>Error: {error}</p>
      )}

      {json && (
        <pre style={{ marginTop: '0.8rem', background: 'var(--ink)', color: '#f0f0ee', padding: '1rem', borderRadius: 8, overflow: 'auto', fontSize: '0.82rem', maxHeight: 340 }}>{json}</pre>
      )}
    </div>
  );
}
