import React, { useEffect, useMemo, useRef, useState } from 'react';

import { useNavigate, useParams, useLocation } from 'react-router-dom';

const BACKEND_BASE = 'http://localhost:5000/api';

const VerifyEmailPage = () => {
  const navigate = useNavigate();
  const { token: tokenFromParams } = useParams();
  const location = useLocation();

  const tokenFromQuery = useMemo(() => {
    const sp = new URLSearchParams(location.search);
    return sp.get('token');
  }, [location.search]);

  const token = tokenFromParams || tokenFromQuery;

  const [status, setStatus] = useState({
    loading: true,
    success: null,
    message: '',
    code: null,
  });

  const hasVerifiedRef = useRef(false);

  useEffect(() => {
    if (!token) return;
    if (hasVerifiedRef.current) return;
    hasVerifiedRef.current = true;

    const run = async () => {
      if (!token) {
        console.warn('❌ VerifyEmailPage: missing token');
        setStatus({ loading: false, success: false, code: 'MISSING_TOKEN', message: 'Missing verification token.' });
        return;
      }

      console.log('🔎 VerifyEmailPage: token to verify:', token);

      try {
        setStatus({ loading: true, success: null, message: '', code: null });

        // Required endpoint supports path param: GET /api/auth/verify-email/:token
        const res = await fetch(`${BACKEND_BASE}/auth/verify-email/${encodeURIComponent(token)}`);
        const raw = await res.text().catch(() => '');
        const data = raw ? (() => { try { return JSON.parse(raw); } catch { return null; } })() : null;

        console.log('📩 VerifyEmailPage: backend response status=', res.status, 'data=', data);

        if (!res.ok || !data?.success) {
          const msg = data?.message || `Verification failed (HTTP ${res.status}).`;
          const code = data?.code || null;
          setStatus({ loading: false, success: false, code, message: msg });

          // Verification can fail due to expired/invalid token.
          // Still allow user to login (backend login has PendingUser fallback).
          setTimeout(() => {
            navigate('/login', { replace: true });
          }, 2500);
          return;
        }


        setStatus({
          loading: false,
          success: true,
          code: data?.code || null,
          message: data?.message || 'Email verified successfully!',
        });

        // Redirect to login after a short delay
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 2000);
      } catch (err) {
        console.error('❌ VerifyEmailPage: fetch error', err);
        setStatus({ loading: false, success: false, code: 'NETWORK_ERROR', message: 'Verification failed. Please try again.' });
      }
    };

    run();
  }, [token, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 text-center">
        {status.loading ? (
          <>
            <div className="mb-4">Verifying your email...</div>
            <div className="text-sm text-gray-500">Please wait.</div>
          </>
        ) : status.success ? (
          <>
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">✅</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Verified</h2>
            <p className="text-gray-600 mb-6">{status.message}</p>
            <p className="text-sm text-gray-500">Redirecting to login...</p>
          </>
        ) : (
          <>
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">❌</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Verification failed</h2>
            <p className="text-gray-600 mb-4">{status.message}</p>
            {status.code ? (
              <p className="text-xs text-gray-500 mb-6">Error code: {status.code}</p>
            ) : null}
            <button
              onClick={() => navigate('/login', { replace: true })}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition font-medium"
            >
              Back to Login
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmailPage;



