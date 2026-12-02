import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getTokenFromRequest } from '@/lib/auth';

let cachedSettingsPayload: { data: any; expiresAt: number } | null = null;
const SETTINGS_CACHE_TTL_MS = 60 * 1000; // 60 seconds

export async function PATCH(request: NextRequest) {
    try {
        const token = await getTokenFromRequest(request);

        // Only Super User can change settings
        if (!token || token.user.role !== 'SUPER_USER') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const {
            maintenanceMode,
            instituteName,
            address,
            phone,
            email,
            website,
            logoUrl,
            signatureUrl,
            colorTheme
        } = body;

        let settings = await db.settings.findFirst({
            include: { institute: true }
        });

        if (!settings) {
            const institute = await db.institute.findFirst();
            if (!institute) {
                return NextResponse.json({ error: 'No institute found to apply settings' }, { status: 404 });
            }

            settings = await db.settings.create({
                data: {
                    instituteId: institute.id,
                    instituteName: instituteName || institute.name,
                    maintenanceMode: typeof maintenanceMode === 'boolean' ? maintenanceMode : false,
                    colorTheme: colorTheme ?? undefined,
                    logoUrl: logoUrl ?? undefined,
                    signatureUrl: signatureUrl ?? undefined,
                    contactInfo: { phone, email, website, address }
                },
                include: { institute: true }
            });
        }

        // Prepare update data for Institute
        const instituteUpdate: any = {};
        if (instituteName !== undefined) instituteUpdate.name = instituteName;
        if (address !== undefined) instituteUpdate.address = address;
        if (phone !== undefined) instituteUpdate.phone = phone;
        if (email !== undefined) instituteUpdate.email = email;
        if (website !== undefined) instituteUpdate.website = website;
        if (logoUrl !== undefined) instituteUpdate.logoUrl = logoUrl;
        if (signatureUrl !== undefined) instituteUpdate.signatureUrl = signatureUrl;
        if (colorTheme !== undefined) instituteUpdate.colorTheme = colorTheme;

        if (Object.keys(instituteUpdate).length > 0 && settings.instituteId) {
            await db.institute.update({
                where: { id: settings.instituteId },
                data: instituteUpdate
            });
        }

        // Prepare update data for Settings
        const settingsUpdate: any = {};
        if (typeof maintenanceMode === 'boolean') settingsUpdate.maintenanceMode = maintenanceMode;
        if (instituteName !== undefined) settingsUpdate.instituteName = instituteName;
        if (logoUrl !== undefined) settingsUpdate.logoUrl = logoUrl;
        if (signatureUrl !== undefined) settingsUpdate.signatureUrl = signatureUrl;
        if (colorTheme !== undefined) settingsUpdate.colorTheme = colorTheme;

        // Merge contact info if any field is present
        if (phone !== undefined || email !== undefined || website !== undefined || address !== undefined) {
            const currentContact = settings.contactInfo as any || {};
            settingsUpdate.contactInfo = {
                ...currentContact,
                ...(phone !== undefined && { phone }),
                ...(email !== undefined && { email }),
                ...(website !== undefined && { website }),
                ...(address !== undefined && { address }),
            };
        }

        if (Object.keys(settingsUpdate).length > 0) {
            settings = await db.settings.update({
                where: { id: settings.id },
                data: settingsUpdate,
                include: { institute: true }
            });
        }

        cachedSettingsPayload = null;

        return NextResponse.json({
            success: true,
            settings
        });

    } catch (error) {
        console.error('Error updating settings:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function GET() {
    try {
        const now = Date.now();
        if (cachedSettingsPayload && now < cachedSettingsPayload.expiresAt) {
            return NextResponse.json(cachedSettingsPayload.data, {
                headers: {
                    'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
                    'X-Cache': 'HIT',
                },
            });
        }

        const settings = await db.settings.findFirst({
            include: { institute: true }
        });

        let payload: any;
        if (!settings) {
            const institute = await db.institute.findFirst();
            if (institute) {
                payload = {
                    maintenanceMode: false,
                    instituteName: institute.name,
                    address: institute.address,
                    phone: institute.phone,
                    email: institute.email,
                    website: institute.website,
                    logoUrl: institute.logoUrl,
                    signatureUrl: institute.signatureUrl,
                    colorTheme: institute.colorTheme
                };
            } else {
                payload = { maintenanceMode: false, instituteName: "Digital School" };
            }
        } else {
            const contactInfo = settings.contactInfo as any || {};
            payload = {
                maintenanceMode: settings.maintenanceMode,
                instituteName: settings.institute?.name || settings.instituteName || "Digital School",
                address: settings.institute?.address || contactInfo.address,
                phone: settings.institute?.phone || contactInfo.phone,
                email: settings.institute?.email || contactInfo.email,
                website: settings.institute?.website || contactInfo.website,
                logoUrl: settings.institute?.logoUrl || settings.logoUrl || "/logo.png",
                signatureUrl: settings.institute?.signatureUrl || settings.signatureUrl,
                colorTheme: settings.institute?.colorTheme || settings.colorTheme
            };
        }

        cachedSettingsPayload = { data: payload, expiresAt: now + SETTINGS_CACHE_TTL_MS };

        return NextResponse.json(payload, {
            headers: {
                'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
                'X-Cache': 'MISS',
            },
        });

    } catch (error) {
        console.error('Error fetching settings:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
