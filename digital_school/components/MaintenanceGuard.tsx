'use client';

import { useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export default function MaintenanceGuard({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const lastCheckedAt = useRef(0);
    const inFlight = useRef(false);

    useEffect(() => {
        // Skip check on maintenance page itself or login
        if (pathname === '/maintenance' || pathname === '/login') return;

        const checkStatus = async (force = false) => {
            if (document.hidden || inFlight.current) return;
            const now = Date.now();
            if (!force && now - lastCheckedAt.current < 60000) return;

            inFlight.current = true;
            try {
                const maintenanceRes = await fetch('/api/maintenance');
                lastCheckedAt.current = Date.now();

                if (maintenanceRes.ok) {
                    const maintenanceData = await maintenanceRes.json();

                    if (maintenanceData.maintenanceMode) {
                        // Only fetch user profile when maintenance mode is active to check for exemption
                        const userRes = await fetch('/api/user', { cache: 'no-store' });
                        if (userRes.ok) {
                            const userData = await userRes.json();
                            const role = userData.user?.role;

                            // If user is Admin or Super User, DO NOT redirect
                            if (role === 'ADMIN' || role === 'SUPER_USER') {
                                return;
                            }

                            // Force logout for restricted users
                            try {
                                await fetch('/api/auth/logout', { method: 'POST' });
                            } catch (e) {
                                console.error('Logout failed', e);
                            }
                        }

                        // Otherwise, redirect to maintenance page
                        router.push('/maintenance');
                    }
                }
            } catch (error) {
                console.error('Maintenance check failed', error);
            } finally {
                inFlight.current = false;
            }
        };

        const handleVisibilityChange = () => {
            if (!document.hidden) {
                checkStatus(false);
            }
        };

        // Defer slightly so critical route data requests aren't contended on mount
        const initialTimer = setTimeout(() => {
            checkStatus(false);
        }, 400);

        document.addEventListener('visibilitychange', handleVisibilityChange);
        const interval = setInterval(() => {
            if (!document.hidden) {
                checkStatus(true);
            }
        }, 180000); // Check every 3 minutes while tab is active

        return () => {
            clearTimeout(initialTimer);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            clearInterval(interval);
        };
    }, [pathname, router]);

    return <>{children}</>;
}
