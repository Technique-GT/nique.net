import path from "node:path";
import dotenv from "dotenv";
import { getEnv } from "./utils/env-validation";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

/** Validated application configuration loaded from the environment. */
export const env = getEnv(process.env);

if (require.main === module) {
    console.log(env);
}
