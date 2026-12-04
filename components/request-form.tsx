'use client';

import { useState, type FormEvent } from 'react';
import { choices } from "../content/request";


export function RequestForm() {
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
        body: JSON.stringify({ email: data.get('email'), area: data.get('area') || undefined }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Please try again.');
      form.reset();
      setState('success');
      setMessage("Thanks, we'll be in touch.");
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error && error.message !== 'Failed to fetch' ? error.message : 'Could not send your request. Please try again.');
    }
  }

  return <form className="request-form" onSubmit={submit}>
    <label htmlFor="email">Work email</label>
    <input id="email" name="email" type="email" autoComplete="email" placeholder="you@company.com" maxLength={254} required />
    <label htmlFor="area">What does your model decide? <span>(optional)</span></label>
    <select id="area" name="area" defaultValue=""><option value="">Select an area</option>{choices.map((choice) => <option key={choice}>{choice}</option>)}</select>
    <button className="button dark-button" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Request a crash test →'}</button>
    <p className={state === 'error' ? 'form-error' : 'form-status'} role="status">{message}</p>
  </form>;
}
