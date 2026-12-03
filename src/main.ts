import { Application, appLogger } from "shared-lib-pg";
import { appConfig } from "./config.ts";
import { emptyBodyPlugin } from "./shared/empty-body-plugin.ts";

function warnMissingKafkaSasl(): void {
  if (appConfig.kafka.sasl !== undefined) {
    return;
  }
  const logData = { brokers: appConfig.kafka.brokers };
  appLogger.error(
    "kafka: no SASL user configured (set CORE_KAFKA_USERNAME / CORE_KAFKA_PASSWORD); csv-sse and Kafka logs connect without authentication",
    logData,
  );
}

const application = new Application(appConfig);
const emptyBody = emptyBodyPlugin();
application.app.use(emptyBody);
warnMissingKafkaSasl();
await application.start();
