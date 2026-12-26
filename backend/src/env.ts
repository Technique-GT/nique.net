import dotenv from "dotenv";
import { getEnv } from "./utils/env-validation";

dotenv.config();
export const env = getEnv(process.env);

if (require.main === module) {
    console.log(env);
}
