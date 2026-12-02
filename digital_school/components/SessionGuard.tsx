"use client";

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export default function SessionGuard() {
    const pathname = usePathname();
    const isShowingModal = useRef(false);
    const lastCheckedAt = useRef(0);
    const inFlight = useRef(false);

    // Don't run on public pages
    const isPublicPage = ['/', '/login', '/signup', '/setup', '/maintenance', '/forgot-password', '/reset-password'].includes(pathname);

    const handleForcedLogout = (data: any) => {
        if (isShowingModal.current) return;
        isShowingModal.current = true;

        // Extract session info
        const info = data.info || data.lastSessionInfo || {};

        // Encode info for the URL (Base64)
        try {
            const infoObj = {
                device: info.device || 'Unknown',
                ip: info.ip || 'Unknown',
                time: info.time || new Date().toISOString()
            };
            const encodedInfo = btoa(JSON.stringify(infoObj));

            // NOTE: The session-token is HttpOnly, so it cannot be deleted here.
            // We rely on the Middleware to delete it when it sees the 'reason' parameter.

            window.location.href = `/login?reason=session_invalidated&info=${encodedInfo}`;
        } catch (e) {
            window.location.href = `/login?reason=session_invalidated`;
        }
    };

    const checkSession = async (force = false) => {
        const now = Date.now();
        if (inFlight.current) return;
        if (!force && now - lastCheckedAt.current < 30000) return;

        inFlight.current = true;
        try {
            const res = await fetch('/api/auth/session', { cache: 'no-store' });
            const data = await res.json();
            lastCheckedAt.current = Date.now();

            if (!res.ok || data.status === 'mismatched') {
                if (data.status === 'mismatched') {
                    handleForcedLogout(data);
                } else if (data.status === 'invalid' || data.status === 'no_token') {
                    window.location.href = '/login?reason=session_expired';
                }
            }
        } catch (error) {
            console.error('[SessionGuard] Polling failed:', error);
        } finally {
            inFlight.current = false;
        }
    };

    useEffect(() => {
        if (isPublicPage || isShowingModal.current) return;

        const handleVisibilityChange = () => {
            if (!document.hidden && !isShowingModal.current) {
                if (Date.now() - lastCheckedAt.current >= 15000) {
                    checkSession(true).catch(() => {});
                }
            }
        };

        // Defer slightly on initial mount so critical page/dashboard requests go first
        const initialTimer = setTimeout(() => {
            checkSession(false).catch(() => {});
        }, 250);

        document.addEventListener('visibilitychange', handleVisibilityChange);

        const pollInterval = setInterval(() => {
            if (!document.hidden && !isShowingModal.current) {
                checkSession(true).catch(() => {});
            }
        }, 120000);

        return () => {
            clearTimeout(initialTimer);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            clearInterval(pollInterval);
        };
    }, [pathname, isPublicPage]);

    return null;
}
