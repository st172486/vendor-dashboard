import dev from "./env/config.development";
import qa from "./env/config.qa";
import staging from "./env/config.staging";
import prod from "./env/config.production";

const env = import.meta.env.VITE_ENVIRONMENT || "development";

type ConfigType = typeof dev;

const configMap: Record<string, ConfigType> = {
  development: dev,
  qa,
  staging,
  production: prod,
};

const config = configMap[env] || dev;
export default config;
