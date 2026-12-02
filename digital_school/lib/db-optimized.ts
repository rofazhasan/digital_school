// lib/db-optimized.ts
import { PrismaClient } from '@prisma/client';
import prismadb from './db';

// Add executeWithConnection extension on top of shared singleton
const extendedPrisma = prismadb.$extends({
    model: {
        $allModels: {
            async executeWithConnection<T>(callback: (db: PrismaClient) => Promise<T>): Promise<T> {
                return callback(prismadb as PrismaClient);
            }
        }
    },
    client: {
        async executeWithConnection<T>(callback: (db: PrismaClient) => Promise<T>): Promise<T> {
            return callback(prismadb as PrismaClient);
        }
    }
});

export default extendedPrisma; 