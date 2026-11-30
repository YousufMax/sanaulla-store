'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, KeyRound, Check } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<'request' | 'confirm' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/auth/password-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || 'Request failed');
      return;
    }
    setMessage(json.message);
    if (json.devResetToken) setToken(json.devResetToken);
    setStep('confirm');
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/auth/password-reset', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json?.error?.message || 'Reset failed');
      return;
    }
    setStep('done');
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-md border border-gray-100">
        <h1 className="text-2xl font-black text-gray-900 font-serif-heading text-center">
          Reset Your Password
        </h1>

        {error && (
          <div className="mt-4 p-3 rounded bg-red-50 text-xs text-red-700 font-medium">{error}</div>
        )}
        {message && (
          <div className="mt-4 p-3 rounded bg-emerald-50 text-xs text-emerald-700 font-medium">{message}</div>
        )}

        {step === 'request' && (
          <form onSubmit={handleRequest} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                Account Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2.5 border border-gray-300 rounded"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-[#e00078] hover:bg-[#b31265] text-white text-xs font-bold py-3 rounded uppercase tracking-wider"
            >
              Send Reset Token
            </button>
          </form>
        )}

        {step === 'confirm' && (
          <form onSubmit={handleConfirm} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                Reset Token
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2.5 border border-gray-300 rounded"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                className="w-full text-xs px-3 py-2.5 border border-gray-300 rounded"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#e00078] hover:bg-[#b31265] text-white text-xs font-bold py-3 rounded uppercase tracking-wider"
            >
              Confirm New Password
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="mt-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>
            <p className="text-xs text-gray-600">Your password has been updated.</p>
            <Link
              href="/login"
              className="inline-block bg-[#e00078] text-white text-xs font-bold px-6 py-2.5 rounded uppercase"
            >
              Return to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
