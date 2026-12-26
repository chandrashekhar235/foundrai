import { config } from "./env";
import { PrismaClient } from "../../generated/client";
const prisma = new PrismaClient({
  datasources: { db: { url: config.databaseUrl } },
});
export default prisma;
