'use client';

import { useState, type FormEvent } from 'react';

export function RequestForm({ suffix = '' }: { suffix?: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === 'sending') return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setState('sending');
    setMessage('');
    try {
      const response = await fetch('/api/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email') }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Please try again.');
      form.reset();
      setState('success');
      setMessage('Thanks, we will be in touch.');
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error && error.message !== 'Failed to fetch' ? error.message : 'Could not send your request. Please try again.');
    }
  }

  const emailId = `em${suffix}`;
  return <form id={`f${suffix}`} className="cta-form" onSubmit={submit}>
    <label htmlFor={emailId} className="sr-only">Work email</label>
    <input className="em" id={emailId} name="email" type="email" autoComplete="email" required placeholder="you@company.com" maxLength={254} />
    <button className="go" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Request a crash test'}</button>
    <p id={`fmsg${suffix}`} className={`mono${state === 'error' ? ' form-error' : ''}`} role="status">{message}</p>
  </form>;
}
