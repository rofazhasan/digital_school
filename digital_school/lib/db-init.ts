import prismadb from './db';

let hasConnected = false;

/**
 * Get shared database client singleton with environment validation
 */
export async function getDatabaseClient() {
  try {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is not set');
    }

    if (!hasConnected) {
      await prismadb.$connect();
      hasConnected = true;
    }
    return prismadb;
  } catch (error) {
    hasConnected = false;
    console.error('❌ Database connection failed:', error);

    if (error instanceof Error) {
      if (error.message.includes('DATABASE_URL')) {
        throw new Error('Database URL not configured. Please set DATABASE_URL environment variable.');
      }
      if (error.message.includes('connection')) {
        throw new Error('Unable to connect to database. Please check your database URL and ensure the database is accessible.');
      }
    }

    throw new Error(`Database connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export default prismadb; 